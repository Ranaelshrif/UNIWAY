package com.uniway.app;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // isolated WALK-TO-MAP prototype registration (ARCore pose only) — prototype-only
        registerPlugin(ARCorePosePlugin.class);
    }
}
