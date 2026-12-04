/**
 * نافذة الدعم الفني (Support Modal)
 * قنوات تواصل + بلاغ عن مشكلة (معاينة مسبقة) + أسئلة شائعة
 */

import React, { useState, useEffect } from 'react';
import {
  X, LifeBuoy, MessageCircle, Mail, Phone, Send, Bug, Lightbulb,
  ChevronDown, ChevronUp, ShieldCheck, GraduationCap, CheckCircle2, AlertCircle
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

// إعدادات قنوات الدعم — حدّثها ببيانات فريق الكلية الرسمية
const SUPPORT_CHANNELS = {
  email: 'uniway.support@asl.edu.eg',     // بريد الدعم الفني
  whatsapp: '+201000000000',              // واتساب الدعم
  phone: '+201000000000',                 // الهاتف
  workingHoursAr: 'الأحد - الخميس • 9:00 ص إلى 3:00 م',
  responseTimeAr: 'عادةً نرد خلال يوم عمل واحد'
};

const FAQ_ITEMS = [
  {
    q: 'الموقع الحي (النقطة الخضراء) مش دقيق جوه المبنى — ليه؟',
    a: 'أقمار GPS مش بتعبر الجدران، فالدقة جوه المباني بتقل جداً. جوّه الملحق بنثبّت موقعك على أقرب عقدة معمارية معتمدة (تقدير). الفناء الخارجي والممرات المكشوفة بدقة عالية. الحل الداخلي النهائي يتطلب شبكة WiFi/BLE داخلية للكلية.'
  },
  {
    q: 'مش لاقي قاعة معينة على الخريطة — إيه الحل؟',
    a: 'استخدم البحث الشامل (أيقونة البحث فوق) بالاسم أو الكود. لو القاعة مش ظاهرة، ممكن تكون غرفة إدارية (غير متاحة للطلاب) أو قيد الاعتماد المعماري. بلّغنا عنها من هنا ونتحقق.'
  },
  {
    q: 'الجدول الدراسي فيه خطأ أو محاضرة مش موجودة',
    a: 'الجدول الرسمي متزامن مع قاعدة بيانات الكلية عبر Supabase ويُحدّث أسبوعياً. لو لقيت خطأ ابعته من نموذج "بلاغ عن مشكلة" مع المستوى والقسم واليوم، وهنراجعه مع مصدر البيانات الرسمي.'
  },
  {
    q: 'التطبيق بيقول "المخطط قيد الإعداد" لمبنى معين',
    a: 'المخططات المعمارية الداخلية متاحة حالياً للمبنى الملحق فقط (4 أدوار). المبنى الرئيسي ومجمع المعامل المركزية بانتظار استلام المخططات الهندسية المعتمدة من الإدارة الهندسية للكلية.'
  }
];

export default function SupportModal({ isOpen, onClose }) {
  const [reportType, setReportType] = useState('bug');
  const [reportText, setReportText] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [contactTouched, setContactTouched] = useState(false);
  const [openFaq, setOpenFaq] = useState(null);
  const [saveState, setSaveState] = useState('idle'); // idle | saving | saved | failed
  const [userEmail, setUserEmail] = useState(null);
  const [myTickets, setMyTickets] = useState(null); // null = لم يُجلب؛ [] = زائر/تفريغة
  const [ticketsErr, setTicketsErr] = useState('');
  const [ticketsLoading, setTicketsLoading] = useState(false);

  const STATUS_TICKET_AR = { new: 'جديدة', in_review: 'قيد المراجعة', resolved: 'حُلّت' };

  const loadMyTickets = async () => {
    setTicketsErr(''); setTicketsLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setMyTickets(null); setTicketsLoading(false); return; } // الزائر لا تظهر له تذاكُر خاصة
    const { data, error } = await supabase
      .from('support_tickets')
      .select('id, kind, message, status, admin_reply, created_at')
      .order('created_at', { ascending: false })
      .limit(20);
    if (error) {
      setMyTickets(null); setTicketsErr('تعذر تحميل تذاكرك — أعد فتح نافذة الدعم أو حاول لاحقًا.');
    } else {
      // RLS يضمن أن هذه تذاكر المستخدم فقط (user_id = auth.uid())
      setMyTickets(data || []);
    }
    setTicketsLoading(false);
  };

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    supabase.auth.getUser().then(({ data }) => {
      const email = data?.user?.email;
      if (cancelled) return;
      setUserEmail(email || null);
      setContactInfo(prev => (contactTouched ? prev : (email || '')));
      loadMyTickets();
    });
    return () => { cancelled = true; };
  }, [isOpen]);

  if (!isOpen) return null;

  // حفظ التذكرة في قاعدة البيانات (جدول support_tickets)
  const saveTicket = async () => {
    if (!reportText || reportText.trim().length < 5) return false;
    setSaveState('saving');
    try {
      const { error } = await supabase.from('support_tickets').insert({
        kind: reportType === 'bug' ? 'bug' : 'idea',
        message: reportText.trim().slice(0, 2000),
        contact: contactInfo.trim() || null,
        user_agent: navigator.userAgent,
        app_version: '2.0'
      });
      if (error) throw error;
      setSaveState('saved');
      return true;
    } catch (e) {
      // الجدول لسه مش منشأ (أو خطأ شبكة) — البلاغ مش هيضيع، بس مش بيتخزن
      console.warn('[Support] ticket insert failed:', e.message);
      setSaveState('failed');
      return false;
    }
  };

  const buildReport = () => {
    const typeAr = reportType === 'bug' ? 'بلاغ مشكلة' : 'اقتراح تحسين';
    return {
      subject: `[UNIWAY ${typeAr}] ${reportText.slice(0, 40) || 'من دون عنوان'}`,
      body: `نوع البلاغ: ${typeAr}\n\nالوصف:\n${reportText || '(غير محدد)'}\n\nبيانات التواصل: ${contactInfo || '(غير محدد)'}\n\n— أُرسل من تطبيق UNIWAY v2.0\n`
    };
  };

  const handleSendEmail = () => {
    const r = buildReport();
    window.location.href = `mailto:${SUPPORT_CHANNELS.email}?subject=${encodeURIComponent(r.subject)}&body=${encodeURIComponent(r.body)}`;
  };

  const handleSendWhatsapp = () => {
    const r = buildReport();
    const phone = SUPPORT_CHANNELS.whatsapp.replace(/[^0-9]/g, '');
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(r.subject + '\n\n' + r.body)}`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true">
      {/* الخلفية المعتمة */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      {/* البطاقة */}
      <div className="relative bg-[var(--app-bg)] w-full sm:max-w-md max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-[var(--app-border)] shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-200">
        {/* الترويسة */}
        <div className="sticky top-0 bg-gradient-to-r from-[#303247] to-[#7772B5] text-[var(--app-primary-text)] p-4 rounded-t-3xl flex items-center justify-between z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
              <LifeBuoy size={18} />
            </div>
            <div>
              <h2 className="text-sm font-black">الدعم الفني</h2>
              <p className="text-[10px] text-[var(--app-primary-text)]/80">فريق UNIWAY في خدمتك</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="إغلاق"
          >
            <X size={17} />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {/* قنوات التواصل السريعة */}
          <div className="grid grid-cols-3 gap-2">
            <a
              href={`https://wa.me/${SUPPORT_CHANNELS.whatsapp.replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noreferrer"
              className="min-h-[64px] p-2.5 rounded-xl bg-green-500/10 border border-green-500/30 text-center flex flex-col items-center justify-center gap-1 hover:bg-green-500/20 transition-colors"
            >
              <MessageCircle size={17} className="text-green-600 dark:text-green-400" />
              <span className="text-[10px] font-bold text-[var(--app-text)]">واتساب</span>
            </a>
            <a
              href={`mailto:${SUPPORT_CHANNELS.email}`}
              className="min-h-[64px] p-2.5 rounded-xl bg-[var(--brand-soft-lilac)]/20 border border-[var(--brand-soft-lilac)]/40 text-center flex flex-col items-center justify-center gap-1 hover:bg-[var(--brand-soft-lilac)]/30 transition-colors"
            >
              <Mail size={17} className="text-[var(--brand-muted-lavender)]" />
              <span className="text-[10px] font-bold text-[var(--app-text)]">بريد إلكتروني</span>
            </a>
            <a
              href={`tel:${SUPPORT_CHANNELS.phone.replace(/\s/g, '')}`}
              className="min-h-[64px] p-2.5 rounded-xl bg-[#F4DDA0]/25 border border-[#F4DDA0]/50 text-center flex flex-col items-center justify-center gap-1 hover:bg-[#F4DDA0]/40 transition-colors"
            >
              <Phone size={17} className="text-[#b8860b]" />
              <span className="text-[10px] font-bold text-[var(--app-text)]">اتصال</span>
            </a>
          </div>

          <div className="text-[10px] text-[var(--app-text-muted)] bg-[var(--app-surface)] border border-[var(--app-border)] rounded-xl p-2.5 flex items-center justify-between">
            <span>{SUPPORT_CHANNELS.workingHoursAr}</span>
            <span className="font-bold">{SUPPORT_CHANNELS.responseTimeAr}</span>
          </div>

          {/* نموذج البلاغ */}
          <div className="bg-[var(--app-surface)] rounded-2xl p-4 border border-[var(--app-border)] space-y-3">
            <h3 className="text-xs font-black text-[var(--app-text)] flex items-center gap-1.5">
              <Bug size={14} className="text-[var(--brand-muted-lavender)]" />
              <span>بلاغ عن مشكلة أو اقتراح</span>
            </h3>

            {/* نوع البلاغ */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setReportType('bug')}
                className={`min-h-[44px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                  reportType === 'bug'
                    ? 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/40'
                    : 'bg-[var(--app-surface-muted)] text-[var(--app-text)] border-[var(--app-border)]'
                }`}
              >
                <Bug size={14} />
                <span>مشكلة</span>
              </button>
              <button
                onClick={() => setReportType('idea')}
                className={`min-h-[44px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                  reportType === 'idea'
                    ? 'bg-green-500/15 text-green-700 dark:text-green-300 border-green-500/40'
                    : 'bg-[var(--app-surface-muted)] text-[var(--app-text)] border-[var(--app-border)]'
                }`}
              >
                <Lightbulb size={14} />
                <span>اقتراح</span>
              </button>
            </div>

            <textarea
              value={reportText}
              onChange={(e) => setReportText(e.target.value)}
              placeholder="اشرح المشكلة أو الاقتراح بالتفصيل: (مثال: القاعة 35 مش ظاهرة على خريطة الدور الثاني...)"
              rows={4}
              className="w-full p-3 rounded-xl bg-[var(--app-surface-muted)] border border-[var(--app-border)] text-xs text-[var(--app-text)] placeholder:text-[var(--app-text-muted)] outline-none focus:border-[var(--brand-muted-lavender)] resize-none"
            />

            <input
              type="text"
              value={contactInfo}
              onChange={(e) => { setContactTouched(true); setContactInfo(e.target.value); }}
              placeholder="بيانات تواصلك (اختياري): إيميل أو رقم واتساب"
              className="w-full min-h-[44px] p-3 rounded-xl bg-[var(--app-surface-muted)] border border-[var(--app-border)] text-xs text-[var(--app-text)] placeholder:text-[var(--app-text-muted)] outline-none focus:border-[var(--brand-muted-lavender)]"
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={async () => { await saveTicket(); handleSendWhatsapp(); }}
                className="min-h-[44px] py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-[var(--app-primary-text)] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors active:scale-95 cursor-pointer"
              >
                <MessageCircle size={15} />
                <span>إرسال واتساب</span>
              </button>
              <button
                onClick={async () => { await saveTicket(); handleSendEmail(); }}
                className="min-h-[44px] py-2.5 rounded-xl bg-[var(--brand-muted-lavender)] hover:opacity-90 text-[var(--app-primary-text)] text-xs font-bold flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
              >
                <Send size={14} />
                <span>إرسال بريد</span>
              </button>
            </div>

            {/* زر حفظ التذكرة في الداتابيس مباشرة */}
            <button
              onClick={async () => {
                  const ok = await saveTicket();
                if (ok) {
                  setReportText('');
                  loadMyTickets(); // تحديث فوري لقائمة «طلباتي» (البريد لا يُفرَّغ لتعمية التلقائية)
                }
              }}
              disabled={saveState === 'saving' || !reportText || reportText.trim().length < 5}
              className="w-full min-h-[44px] py-2.5 rounded-xl bg-[var(--app-surface-muted)] border border-[var(--brand-muted-lavender)]/40 text-[var(--brand-muted-lavender)] text-xs font-bold flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {saveState === 'saving' ? (
                <>
                  <span className="animate-spin h-3.5 w-3.5 border-2 border-current border-t-transparent rounded-full" />
                  <span>جارٍ الحفظ…</span>
                </>
              ) : saveState === 'saved' ? (
                <>
                  <CheckCircle2 size={15} className="text-green-600 dark:text-green-400" />
                  <span>تم حفظ بلاغك ووصل للإدارة ✅</span>
                </>
              ) : (
                <>
                  <ShieldCheck size={15} />
                  <span>حفظ البلاغ في قاعدة البيانات</span>
                </>
              )}
            </button>
            {saveState === 'failed' && (
              <p className="text-[10px] text-amber-600 dark:text-amber-400 flex items-center gap-1">
                <AlertCircle size={12} />
                <span>اتحفظت نسخة مش بتبعت — استخدم زر الواتساب أو البريد للإرسال المباشر.</span>
              </p>
            )}
            {saveState === 'saved' && (
              <p className="text-[10px] text-[var(--app-text-muted)] leading-relaxed">
                ملاحظة بودقة: متابعة حالة البلاغ تحدث عبر قنوات التواصل أعلاه — التطبيق يُرسل البلاغ للإدارة ولا يعرض تذاكرك داخل الواجهة حاليًا.
              </p>
            )}
          </div>

          {/* طلباتي — تذاكر المستخدم المسجّل فقط (RLS تحمي العزل) */}
          {userEmail && (
            <div className="bg-[var(--app-surface)] rounded-2xl p-4 border border-[var(--app-border)] space-y-2">
              <h3 className="text-xs font-black text-[var(--app-text)] pb-1.5 border-b border-[var(--app-border)] flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-[var(--brand-muted-lavender)]" />
                <span>طلباتي</span>
              </h3>
              {ticketsLoading ? (
                <p className="text-[11px] text-[var(--app-text-muted)] py-3 text-center flex items-center justify-center gap-2">
                  <span className="animate-spin h-3.5 w-3.5 border-2 border-[var(--brand-muted-lavender)] border-t-transparent rounded-full" />
                  <span>جارٍ تحميل تذاكرك…</span>
                </p>
              ) : ticketsErr ? (
                <p className="text-[11px] text-amber-600 dark:text-amber-300 py-2 flex items-start gap-1">
                  <AlertCircle size={13} className="shrink-0 mt-0.5" />
                  <span>{ticketsErr}</span>
                </p>
              ) : !myTickets || myTickets.length === 0 ? (
                <p className="text-[11px] text-[var(--app-text-muted)] py-3 text-center">
                  لا توجد طلبات مسجّلة محفوظة بحسابك بعد — أرسل بلاغاً من الأعلى وسُتحفلك هنا بحالتها الرسمية.
                </p>
              ) : (
                <div className="space-y-2">
                  {myTickets.map(t => (
                    <div key={t.id} className="rounded-xl bg-[var(--app-surface-muted)] border border-[var(--app-border)] p-2.5 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[11px] font-bold text-[var(--app-text)] line-clamp-1">
                          {t.kind === 'idea' ? '🔧 اقتراح' : '🐞 مشكلة'} — {t.message.slice(0, 60)}{t.message.length > 60 ? '…' : ''}
                        </p>
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                          t.status === 'resolved' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' :
                          t.status === 'in_review' ? 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300' :
                          'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'}`}>
                          {STATUS_TICKET_AR[t.status] || t.status}
                        </span>
                      </div>
                      <p className="text-[10px] text-[var(--app-text-muted)]">
                        {new Intl.DateTimeFormat('ar-EG', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(t.created_at))}
                      </p>
                      {t.admin_reply && (
                        <div className="text-[10px] p-2 rounded-lg bg-[var(--brand-sage-green)]/15 border border-[var(--brand-sage-green)]/40 text-[var(--brand-sage-text)] dark:text-[var(--brand-sage-green)]">
                          رد الإدارة: {t.admin_reply}
                        </div>
                      )}
                    </div>
                  ))}
                  <p className="text-[10px] text-[var(--app-text-muted)]">
                    هذه تذاكرك أنت فقًط — عرضها محمي على السيرفر (لا أحد يقرأ تذكرة غيره). قد تستغرقها الإدارة يومًا عملًا للمراجعة.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* الأسئلة الشائعة */}
          <div className="bg-[var(--app-surface)] rounded-2xl p-4 border border-[var(--app-border)] space-y-2">
            <h3 className="text-xs font-black text-[var(--app-text)] pb-1.5 border-b border-[var(--app-border)]">
              الأسئلة الشائعة
            </h3>
            {FAQ_ITEMS.map((item, i) => (
              <div key={i} className="rounded-xl border border-[var(--app-border)] overflow-hidden bg-[var(--app-surface-muted)]">
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full min-h-[44px] px-3 py-2.5 flex items-center justify-between gap-2 text-right cursor-pointer hover:bg-[var(--brand-soft-lilac)]/10 transition-colors"
                >
                  <span className="text-[11px] font-bold text-[var(--app-text)]">{item.q}</span>
                  {openFaq === i ? <ChevronUp size={15} className="shrink-0 text-[var(--brand-muted-lavender)]" /> : <ChevronDown size={15} className="shrink-0 text-[var(--app-text-muted)]" />}
                </button>
                {openFaq === i && (
                  <p className="px-3 pb-3 text-[11px] text-[var(--app-text-muted)] leading-relaxed">
                    {item.a}
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* تذييل معلومات */}
          <div className="text-center text-[10px] text-[var(--app-text-muted)] flex items-center justify-center gap-1.5">
            <GraduationCap size={12} />
            <span>UNIWAY v2.0 — كلية البنات للآداب والعلوم والتربية • جامعة عين شمس</span>
          </div>
        </div>
      </div>
    </div>
  );
}
