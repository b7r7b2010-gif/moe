
import React, { useState, useEffect, useCallback, memo } from 'react';
import { supabase, saveEvaluation, fetchEvaluations } from './services/supabase';
import { Criteria, Evaluation } from './types';
import { GoogleGenAI } from "@google/genai";
import * as XLSX from 'xlsx';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';

const LOGO_URL = "https://up6.cc/2026/01/176814800560681.png";
const ADMIN_EMAIL = "abdulmajeed.s1447@gmail.com";

// تهيئة الذكاء الاصطناعي
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const translateCriteria = (id: number): string => {
    const names: Record<number, string> = {
        1: "أداء الواجبات الوظيفية", 2: "التفاعل مع المجتمع المهني", 3: "التفاعل مع أولياء الأمور",
        4: "التنويع في استراتيجيات التدريس", 5: "تحسين نتائج المتعلمين", 6: "إعداد وتنفيذ خطة التعلم",
        7: "توظيف تقنيات التعلم", 8: "تهيئة البيئة التعليمية", 9: "الإدارة الصفية",
        10: "تحليل نتائج المتعلمين", 11: "تنوع أساليب التقويم"
    };
    return names[id] || "";
};

// المعايير التفصيلية المستخرجة من الصورة المرفقة
const criteriaBenchmarks: Record<number, string> = {
    1: "التقيد بالدوام الرسمي، تأدية الحصص وفق الجدول، الإشراف والمناوبة، إعداد ومتابعة الدروس والواجبات.",
    2: "المشاركة الفاعلة في مجتمعات التعلم المهنية، تبادل الزيارات، الدروس التطبيقية، بحث الدرس، حضور الدورات.",
    3: "التواصل الفعال مع أولياء الأمور بالتنسيق مع الموجه الطلابي، تزويدهم بمستويات الطلاب، تفعيل الخطة الأسبوعية.",
    4: "استخدام استراتيجيات متنوعة تناسب مستويات الطلاب، مراعاة الفروق الفردية.",
    5: "معالجة الفاقد التعليمي، وضع الخطط العلاجية للطلاب الضعاف والإثرائية للمتميزين، تكريم الطلاب.",
    6: "توزيع المنهج وإعداد الدروس، إعداد الواجبات والاختبارات، تنفيذ الدروس.",
    7: "دمج التقنية في التعليم، التنويع في الوسائل التعليمية المناسبة.",
    8: "مراعاة حاجات الطلاب، التهيئة النفسية، التحفيز المادي والمعنوي، توفير متطلبات الدرس.",
    9: "ضبط سلوك الطلاب، شد الانتباه، مراعاة الفروق الفردية، متابعة الحضور والغياب والتأخر.",
    10: "تحليل نتائج الاختبارات الفترية والنهائية، تصنيف الطلاب، معالجة الفاقد، تحديد نقاط القوة والضعف.",
    11: "تطبيق الاختبارات الورقية والالكترونية، المشاريع الطلابية، المهام الأدائية، ملفات إنجاز الطلاب."
};

export default function App() {
    const [user, setUser] = useState<any>(null);
    const [view, setView] = useState<'teacher' | 'manager' | 'auth'>('auth');
    const [reports, setReports] = useState<Evaluation[]>([]);
    const [loading, setLoading] = useState(false);
    const [auth, setAuth] = useState({ email: '', password: '', error: '', mode: 'login' });

    const loadReports = useCallback(async () => {
        const data = await fetchEvaluations();
        setReports(data || []);
    }, []);

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => handleSession(session));
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => handleSession(session));
        return () => subscription.unsubscribe();
    }, []);

    useEffect(() => { if (user) loadReports(); }, [user, loadReports]);

    const handleSession = (session: any) => {
        if (session) {
            setUser(session.user);
            const isAdmin = session.user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
            setView(isAdmin ? 'manager' : 'teacher');
        } else {
            setUser(null);
            setView('auth');
        }
    };

    const handleAuth = async () => {
        setLoading(true);
        const { error } = auth.mode === 'login' 
            ? await supabase.auth.signInWithPassword({ email: auth.email, password: auth.password })
            : await supabase.auth.signUp({ email: auth.email, password: auth.password });
        if (error) setAuth(p => ({ ...p, error: error.message }));
        setLoading(false);
    };

    if (view === 'auth') return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-slate-100">
            <div className="glass-card rounded-[3rem] shadow-2xl w-full max-w-md overflow-hidden border-none">
                <div className="bg-[#002b2d] p-10 text-center relative">
                    <img src={LOGO_URL} alt="Logo" className="w-full max-w-[280px] mx-auto mb-6" />
                    <h1 className="text-xl font-bold text-white uppercase tracking-widest">نظام الأداء التعليمي</h1>
                </div>
                <div className="p-10 text-center bg-white">
                    <div className="space-y-4">
                        <input type="email" placeholder="البريد الإلكتروني" value={auth.email} onChange={e => setAuth(p=>({...p, email:e.target.value}))} className="w-full p-4 moe-input rounded-2xl text-center" />
                        <input type="password" placeholder="كلمة المرور" value={auth.password} onChange={e => setAuth(p=>({...p, password:e.target.value}))} className="w-full p-4 moe-input rounded-2xl text-center" />
                        {auth.error && <p className="text-red-500 text-xs font-bold">{auth.error}</p>}
                        <button onClick={handleAuth} className="w-full moe-btn-primary py-4 rounded-2xl font-bold text-lg mt-6">
                            {auth.mode === 'login' ? 'دخول النظام' : 'إنشاء حساب جديد'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen pb-20">
            <header className="bg-[#002b2d] text-white p-5 shadow-2xl flex justify-between items-center sticky top-0 z-50 border-b-4 border-moe-gold">
                <img src={LOGO_URL} alt="Logo" className="w-48 md:w-56" />
                <div className="flex items-center gap-3 text-xs font-bold">
                    <span className="hidden md:inline bg-moe-gold/20 px-4 py-2 rounded-full border border-moe-gold/30">
                        {view === 'manager' ? '💎 لوحة القيادة الذكية' : `👤 معلم: ${user.email}`}
                    </span>
                    <button onClick={() => supabase.auth.signOut()} className="bg-white/10 hover:bg-white/20 px-4 py-2 rounded-xl transition-all">خروج</button>
                </div>
            </header>
            <main className="max-w-7xl mx-auto p-6 lg:p-10">
                {view === 'manager' ? <ManagerDashboard reports={reports} /> : <div className="text-center p-20 glass-card rounded-3xl">واجهة المعلم قيد التطوير... يرجى تسجيل الدخول كمدير.</div>}
            </main>
        </div>
    );
}

function ManagerDashboard({ reports }: { reports: any[] }) {
    const [selectedTeacher, setSelectedTeacher] = useState<string | null>(null);
    const [analyzing, setAnalyzing] = useState<number | null>(null);
    const [aiResults, setAiResults] = useState<Record<number, any>>({});

    const teachers = Array.from(new Set(reports.map(r => r.user_email)));
    const filteredReports = selectedTeacher ? reports.filter(r => r.user_email === selectedTeacher) : reports;

    const performRealAIAnalysis = async (report: any) => {
        setAnalyzing(report.id);
        const criteriaName = translateCriteria(report.criteria_id);
        const benchmark = criteriaBenchmarks[report.criteria_id];
        const contentStr = JSON.stringify(report.content);

        const prompt = `
            بصفتك خبير جودة تعليمي في وزارة التعليم السعودية، قم بتحليل جودة "ملف المعلم" المرفق بناءً على الصورة المرفقة للاستمارة الرسمية.
            
            العنصر المطلوب تقييمه: ${criteriaName}
            أمثلة التحقق الرسمية للمقارنة: ${benchmark}
            
            محتوى تقرير المعلم الحالي:
            ${contentStr}

            المطلوب منك بدقة:
            1. فحص مدى مطابقة محتوى المعلم مع "أمثلة التحقق الرسمية".
            2. تحديد "درجة التقييم" من 1 إلى 5 بناءً على سلم التقدير في الصورة.
            3. كتابة نقد مهني يوضح جودة الملف أو الرابط، وما إذا كان الرابط فعلاً يحتوي على شواهد كافية بناءً على وصف المعلم.
            4. تقديم "توصية تطويرية" لرفع مستوى الملف.

            أجب بصيغة JSON حصراً كالتالي:
            { "score": 5, "analysis": "تحليل معمق هنا يربط بين المحتوى والمعايير", "advice": "نصيحة عملية هنا" }
        `;

        try {
            const result = await ai.models.generateContent({
                model: "gemini-3-flash-preview",
                contents: prompt,
                config: { responseMimeType: "application/json" }
            });
            
            const aiData = JSON.parse(result.text || "{}");
            setAiResults(prev => ({ ...prev, [report.id]: aiData }));
            
            // حفظ التحليل في قاعدة البيانات
            await supabase.from('evaluations').update({
                ai_score: aiData.score,
                ai_feedback: aiData.analysis
            }).eq('id', report.id);

        } catch (error) {
            console.error("AI Analysis Failed", error);
            setAiResults(prev => ({ ...prev, [report.id]: { score: 0, analysis: "عذراً، لم نتمكن من تحليل الملف حالياً.", advice: "تأكد من جودة الرابط المرفق." } }));
        } finally {
            setAnalyzing(null);
        }
    };

    const radarData = Array.from({length: 11}, (_, i) => {
        const id = i + 1;
        const items = reports.filter(r => r.user_email === selectedTeacher && r.criteria_id === id);
        const avgScore = items.length > 0 
            ? items.reduce((acc, curr) => acc + (curr.ai_score || 0), 0) / items.length 
            : 0;
        return {
            subject: id.toString(),
            score: avgScore || 0,
            fullMark: 5
        };
    });

    return (
        <div className="space-y-10 text-right animate-fade-in">
            {/* هيدر المدير */}
            <div className="bg-[#002b2d] p-12 rounded-[3.5rem] text-white shadow-2xl relative overflow-hidden border-b-8 border-moe-gold">
                <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none" style={{ backgroundImage: `url('https://www.transparenttextures.com/patterns/carbon-fibre.png')` }}></div>
                <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-8">
                    <div>
                        <h2 className="text-4xl font-black mb-4 flex items-center gap-4">
                            <span className="bg-moe-gold text-white p-3 rounded-2xl shadow-xl">👑</span>
                            مركز التدقيق والاعتماد
                        </h2>
                        <p className="text-moe-gold/90 font-bold text-lg">نظام تقييم الأداء الوظيفي القائم على الذكاء الاصطناعي والمعايير الوزارية.</p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                {/* الجانب الأيمن: قائمة المعلمين والإحصائيات */}
                <div className="lg:col-span-4 space-y-8">
                    <div className="glass-card p-8 rounded-[3rem] shadow-xl border-t-8 border-moe-gold">
                        <h3 className="text-xl font-black text-[#002b2d] mb-6">👩‍🏫 قائمة المعلمين</h3>
                        <div className="space-y-3">
                            <button onClick={() => setSelectedTeacher(null)} className={`w-full p-5 rounded-2xl text-right font-bold transition-all ${!selectedTeacher ? 'bg-[#002b2d] text-white shadow-xl' : 'bg-gray-100 text-gray-400 hover:bg-gray-200'}`}>عرض الكل</button>
                            {teachers.map((email: any) => (
                                <button key={email} onClick={() => setSelectedTeacher(email)} className={`w-full p-5 rounded-2xl text-right font-bold transition-all flex justify-between items-center ${selectedTeacher === email ? 'bg-moe-gold text-white shadow-xl scale-105' : 'bg-gray-50 text-gray-400 hover:bg-gray-100'}`}>
                                    <span>👤 {email.split('@')[0]}</span>
                                    <span className="text-[10px] opacity-70">{reports.filter(r => r.user_email === email).length} ملف</span>
                                </button>
                            ))}
                        </div>
                    </div>
                    
                    {selectedTeacher && (
                        <div className="glass-card p-8 rounded-[3rem] shadow-xl min-h-[400px]">
                            <h3 className="text-lg font-black text-[#002b2d] mb-6 text-center">📊 تحليل توازن الجدارات</h3>
                            <div className="w-full h-80 flex items-center justify-center">
                                <ResponsiveContainer width="100%" height="100%">
                                    <RadarChart cx="50%" cy="50%" outerRadius="60%" data={radarData}>
                                        <PolarGrid />
                                        <PolarAngleAxis dataKey="subject" tick={{fontSize: 10}} />
                                        <PolarRadiusAxis angle={30} domain={[0, 5]} />
                                        <Radar name="الأداء الحقيقي" dataKey="score" stroke="#a6893a" fill="#a6893a" fillOpacity={0.6} />
                                    </RadarChart>
                                </ResponsiveContainer>
                            </div>
                            <p className="text-[9px] text-center text-gray-400 mt-4">الأرقام تمثل أرقام المعايير الـ 11 في الاستمارة</p>
                        </div>
                    )}
                </div>

                {/* الجانب الأيسر: عرض التقارير والتحليل */}
                <div className="lg:col-span-8 space-y-8">
                    {filteredReports.map((r: any) => (
                        <div key={r.id} className="glass-card p-10 rounded-[3.5rem] border-r-[15px] border-moe shadow-lg hover:shadow-2xl transition-all relative">
                            <div className="flex flex-col md:flex-row justify-between items-start gap-6">
                                <div className="space-y-3 flex-1">
                                    <div className="flex items-center gap-3">
                                        <span className="bg-[#002b2d] text-white px-4 py-2 rounded-xl text-[10px] font-black shadow-md uppercase">المعيار {r.criteria_id}</span>
                                        <span className="text-[10px] text-gray-400 font-bold">{new Date(r.created_at).toLocaleDateString('ar-EG')}</span>
                                    </div>
                                    <h4 className="text-2xl font-black text-[#002b2d] mt-4">
                                        {r.type === 'smart_link' ? `🔗 ${r.content.context}` : `📄 ${r.content.activity || 'نشاط مدرسي'}`}
                                    </h4>
                                    <p className="text-xs text-moe/60 font-bold italic">بواسطة المعلم: {r.user_email}</p>
                                </div>
                                <div className="flex flex-col gap-3 shrink-0">
                                    <button 
                                        onClick={() => performRealAIAnalysis(r)}
                                        disabled={analyzing === r.id}
                                        className={`moe-btn-primary px-10 py-5 rounded-[2.5rem] text-sm font-black shadow-xl flex items-center gap-3 justify-center ${analyzing === r.id ? 'opacity-50' : ''}`}
                                    >
                                        {analyzing === r.id ? (
                                            <>
                                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                                جاري التدقيق...
                                            </>
                                        ) : '🧪 تدقيق الجودة بالذكاء'}
                                    </button>
                                    {r.type === 'smart_link' && (
                                        <a href={r.content.url} target="_blank" className="moe-btn-secondary px-10 py-5 rounded-[2.5rem] text-sm font-black text-center border-2 border-[#002b2d]/10">
                                            📂 فحص المرفقات
                                        </a>
                                    )}
                                </div>
                            </div>

                            {/* لوحة نتائج التقييم الحقيقية */}
                            {(aiResults[r.id] || r.ai_feedback) && (
                                <div className="mt-10 grid grid-cols-1 md:grid-cols-12 gap-8 animate-fade-in">
                                    <div className="md:col-span-3 bg-moe-gold text-white p-8 rounded-[3rem] flex flex-col items-center justify-center shadow-2xl relative overflow-hidden">
                                        <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -mr-10 -mt-10"></div>
                                        <p className="text-xs font-bold opacity-80 mb-2">درجة التحقق</p>
                                        <p className="text-6xl font-black">{aiResults[r.id]?.score || r.ai_score || '-'}</p>
                                        <p className="text-[10px] mt-2 font-bold tracking-widest uppercase">من أصل 5</p>
                                    </div>
                                    <div className="md:col-span-9 bg-[#002b2d] text-white p-10 rounded-[3rem] shadow-2xl border-b-8 border-moe-gold relative">
                                        <div className="relative z-10 space-y-6">
                                            <div>
                                                <h5 className="text-moe-gold text-xs font-black uppercase mb-3 flex items-center gap-2">
                                                    <span>🔍</span> تقرير الاعتماد الفني:
                                                </h5>
                                                <p className="text-sm leading-relaxed font-medium opacity-95">
                                                    {aiResults[r.id]?.analysis || r.ai_feedback}
                                                </p>
                                            </div>
                                            { (aiResults[r.id]?.advice || "") && (
                                                <div className="bg-white/5 p-6 rounded-3xl border border-white/5 border-dashed">
                                                    <h5 className="text-moe-gold text-[10px] font-black mb-2 tracking-tighter">💡 خريطة الطريق للتطوير:</h5>
                                                    <p className="text-xs opacity-70 italic leading-relaxed">{aiResults[r.id]?.advice}</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}

                    {filteredReports.length === 0 && (
                        <div className="text-center py-40 bg-white rounded-[4rem] border-4 border-dashed border-gray-100">
                            <div className="text-8xl mb-6 opacity-5">📋</div>
                            <p className="text-gray-300 text-2xl font-black">لا توجد سجلات تحتاج للمعالجة</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
