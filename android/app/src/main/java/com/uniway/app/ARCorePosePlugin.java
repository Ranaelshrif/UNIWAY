package com.uniway.app;

// UNIWAY — معزول WALK-TO-MAP prototype plugin (pose فقط؛ لا التقط صور، لا رفع، لا إنتاج).
// وكالت: جلسة ARCore برَأس OpenGL لحالة state فقط؛ كل الخطأ هو أذونات مستقبلية.
// لا إنتاجية: لا يُستخدم هذا الملف من أي تقنية الملاحة المنتouce (production navigation code).

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.annotation.PermissionCallback;
import com.getcapacitor.PermissionState;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import com.google.ar.core.ArCoreApk;
import com.google.ar.core.Config;
import com.google.ar.core.Frame;
import com.google.ar.core.LightEstimate;
import com.google.ar.core.Pose;
import com.google.ar.core.Session;
import com.google.ar.core.TrackingFailureReason;
import com.google.ar.core.TrackingState;

import android.opengl.EGL14;
import android.opengl.EGLConfig;
import android.opengl.EGLContext;
import android.opengl.EGLDisplay;
import android.opengl.EGLSurface;
import android.opengl.GLES11Ext;
import android.opengl.GLES20;

import java.lang.ref.WeakReference;
import java.util.concurrent.atomic.AtomicBoolean;

@CapacitorPlugin(
    name = "ARCorePose",
    permissions = { @Permission(alias = "camera", strings = { Manifest.permission.CAMERA }) }
)
public class ARCorePosePlugin extends Plugin {

    private static final int CAMERA_REQ = 5011;

    private Session session;
    private Thread worker;
    private final AtomicBoolean running = new AtomicBoolean(false);

    /* ============================ availability ============================ */
    @PluginMethod
    public void isSupported(PluginCall call) {
        try {
            Activity act = getActivity();
            if (act == null) { call.reject("no_activity"); return; }
            ArCoreApk.Availability av = ArCoreApk.getInstance().checkAvailability(act);
            JSObject r = new JSObject();
            r.put("available", av.isSupported());
            r.put("status", av.name());
            r.put("needsInstall", av != ArCoreApk.Availability.SUPPORTED_INSTALLED
                    && av != ArCoreApk.Availability.SUPPORTED_APK_TOO_OLD);
            r.put("deviceChecked", true);
            call.resolve(r);
        } catch (Throwable t) { call.reject("check_failed", t.getMessage()); }
    }

    /* ============================ runtime camera permission ============================ */
    @PluginMethod
    public void requestCameraPermission(PluginCall call) {
        Activity act = getActivity();
        if (act == null) { call.reject("no_activity"); return; }
        if (ContextCompat.checkSelfPermission(act, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
            JSObject r = new JSObject(); r.put("granted", true); r.put("already", true); call.resolve(r); return;
        }
        // Capacitor 9 permission flow: alias defined in @CapacitorPlugin(permissions) + @PermissionCallback handler
        requestPermissionForAlias("camera", call, "onCameraPermissionResult");
    }

    @PermissionCallback
    private void onCameraPermissionResult(PluginCall call) {
        JSObject r = new JSObject();
        r.put("granted", getPermissionState("camera") == PermissionState.GRANTED);
        call.resolve(r);
    }

    /* ============================ session start/stop ============================ */
    @PluginMethod
    public void start(final PluginCall call) {
        Activity act = getActivity();
        if (act == null) { call.reject("no_activity"); return; }
        if (ContextCompat.checkSelfPermission(act, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
            call.reject("camera_permission_missing"); return;
        }
        if (running.get()) { JSObject r = new JSObject(); r.put("started", true); r.put("already", true); call.resolve(r); return; }
        try {
            ArCoreApk.InstallStatus is = ArCoreApk.getInstance().requestInstall(act, true);
            if (is == ArCoreApk.InstallStatus.INSTALL_REQUESTED) {
                JSObject r = new JSObject();
                r.put("started", false); r.put("reason", "arcore_install_requested");
                call.resolve(r); return;
            }
        } catch (Throwable t) {
            call.reject("arcore_install_error", t.getMessage()); return;
        }

        worker = new Thread(() -> runSession(act), "arcorepose-worker");
        worker.setDaemon(true);
        worker.start();
        JSObject r = new JSObject(); r.put("started", true); r.put("thread", "worker"); call.resolve(r);
    }

    @PluginMethod
    public void stop(PluginCall call) {
        running.set(false);
        Session s = session;
        if (s != null) { try { s.pause(); } catch (Throwable ignored) {} }
        // worker exits automatically when running=false; check if alive
        Thread w = worker;
        if (w != null && w.isAlive()) {
            try { w.join(1500); } catch (InterruptedException ignored) {}
        }
        JSObject r = new JSObject(); r.put("stopped", true); call.resolve(r);
    }

    @PluginMethod
    public void getSessionState(PluginCall call) {
        JSObject r = new JSObject();
        r.put("running", running.get()); // live tracking state reaches JS via 'pose' events; no cross-thread update() here
        call.resolve(r);
    }

    /* ============================ session engine ============================ */
    private void runSession(Activity act) {
        Session sess = null;
        EGLDisplay d = null;
        try {
            d = egl14.createDisplay();
            if (d == null) { fail("egl_no_display"); return; }
            EGLContext ctx = egl14.createContext(d);
            if (ctx == null) { fail("egl_no_context"); return; }
            EGLSurface surf = egl14.createSurface(d, ctx);
            if (surf == null) { fail("egl_no_surface"); return; }
            if (!EGL14.eglMakeCurrent(d, surf, surf, ctx)) { fail("egl_make_current"); return; }
            int texId = oesTexture();
            if (texId <= 0) { fail("oes_texture_failed"); return; }

            sess = new Session(act);
            Config cfg = new Config(sess);
            cfg.setLightEstimationMode(Config.LightEstimationMode.ENVIRONMENTAL_HDR);
            cfg.setFocusMode(Config.FocusMode.AUTO);
            sess.configure(cfg);
            sess.setCameraTextureName(texId);
            sess.resume();
            session = sess;
            running.set(true);
            emit("started", null);

            long watchdog = 0;
            while (running.get()) {
                Frame f;
                try { f = sess.update(); } catch (Throwable t) {
                    emit("session_update_error", t.getMessage());
                    Thread.sleep(250);
                    continue;
                }
                com.google.ar.core.Camera cam = f.getCamera();
                TrackingState ts = cam.getTrackingState();
                Pose pose = cam.getPose();
                float[] tx = pose.getTranslation(); float[] q = pose.getRotationQuaternion();
                com.google.ar.core.LightEstimate le = f.getLightEstimate();
                float pix = le.getPixelIntensity();
                TrackingFailureReason fr = cam.getTrackingFailureReason();
                boolean lost = ts != TrackingState.TRACKING;
                boolean lowLight = pix < 0.35f;

                JSObject ev = new JSObject();
                ev.put("timestamp", System.currentTimeMillis());
                ev.put("tx", tx[0]); ev.put("ty", tx[1]); ev.put("tz", tx[2]);
                ev.put("qx", q[0]); ev.put("qy", q[1]); ev.put("qz", q[2]); ev.put("qw", q[3]);
                ev.put("trackingState", ts.name());
                ev.put("pixelIntensity", pix);
                ev.put("trackingLost", lost);
                ev.put("lowLight", lowLight);
                if (fr != TrackingFailureReason.NONE) ev.put("failureReason", fr.name());
                emit("pose", ev.toString());

                if (lowLight || lost) {
                    JSObject s2 = new JSObject();
                    s2.put("lost", lost);
                    s2.put("lowLight", lowLight);
                    s2.put("timestamp", System.currentTimeMillis());
                    emit("trackingChanged", s2.toString()); // JS decides pause/resume; plugin does not self-pause
                }
                Thread.sleep(50);
            }
            if (sess != null) { try { sess.pause(); } catch (Throwable ignored) {} }
        } catch (Throwable t) {
            fail(t.getClass().getSimpleName() + ": " + t.getMessage());
        } finally {
            running.set(false);
            session = null;
            if (d != null) egl14.teardown(d);
        }
    }

    private void fail(String why) {
        running.set(false);
        emit("failed", why);
    }
    private void emit(String name, String detail) {
        String jv = detail == null ? "{}" : detail;
        try { bridge.triggerJSEvent(name, "com.uniway.app.ARCorePose", jv); }
        catch (Throwable ignored) {}
        try { bridge.triggerJSEvent(name, "ARCorePose", jv); }
        catch (Throwable ignored) {}
    }

    @Override
    protected void handleOnDestroy() {
        running.set(false);
        try { if (session != null) session.pause(); } catch (Throwable ignored) {}
        super.handleOnDestroy();
    }

    /* ============================ minimal EGL ============================ */
    private static final class egl14 {
        static EGLDisplay createDisplay() {
            EGLDisplay d = EGL14.eglGetDisplay(EGL14.EGL_DEFAULT_DISPLAY);
            if (d == EGL14.EGL_NO_DISPLAY) return null;
            int[] ver = new int[2];
            if (!EGL14.eglInitialize(d, ver, 0, ver, 1)) return null;
            return d;
        }
        static EGLConfig pickConfig(EGLDisplay d) {
            int[] attribs = {
                EGL14.EGL_RED_SIZE, 8, EGL14.EGL_GREEN_SIZE, 8,
                EGL14.EGL_BLUE_SIZE, 8, EGL14.EGL_ALPHA_SIZE, 8,
                EGL14.EGL_RENDERABLE_TYPE, EGL14.EGL_OPENGL_ES2_BIT,
                EGL14.EGL_NONE
            };
            EGLConfig[] cfgs = new EGLConfig[8];
            int[] n = new int[1];
            if (!EGL14.eglChooseConfig(d, attribs, 0, cfgs, 0, 8, n, 0) || n[0] == 0) return null;
            return cfgs[0];
        }
        static EGLContext createContext(EGLDisplay d) {
            EGLConfig c = pickConfig(d);
            if (c == null) return null;
            int[] attrs = {EGL14.EGL_CONTEXT_CLIENT_VERSION, 2, EGL14.EGL_NONE};
            return EGL14.eglCreateContext(d, c, EGL14.EGL_NO_CONTEXT, attrs, 0);
        }
        static EGLSurface createSurface(EGLDisplay d, EGLContext c) {
            EGLConfig cfg = pickConfig(d);
            if (cfg == null) return null;
            int[] pb = {EGL14.EGL_WIDTH, 64, EGL14.EGL_HEIGHT, 64, EGL14.EGL_NONE};
            return EGL14.eglCreatePbufferSurface(d, cfg, pb, 0);
        }
        static void teardown(EGLDisplay d) {
            try {
                EGL14.eglMakeCurrent(d, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_CONTEXT);
                EGL14.eglTerminate(d);
            } catch (Throwable ignored) {}
        }
    }
    private int oesTexture() {
        int[] tex = new int[1];
        GLES20.glGenTextures(1, tex, 0);
        GLES20.glBindTexture(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, tex[0]);
        GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, GLES20.GL_TEXTURE_MIN_FILTER, GLES20.GL_NEAREST);
        GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, GLES20.GL_TEXTURE_MAG_FILTER, GLES20.GL_NEAREST);
        GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, GLES20.GL_TEXTURE_WRAP_S, GLES20.GL_CLAMP_TO_EDGE);
        GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, GLES20.GL_TEXTURE_WRAP_T, GLES20.GL_CLAMP_TO_EDGE);
        return tex[0] > 0 ? tex[0] : -1;
    }
}
