const firebaseConfig = {
  apiKey: "AIzaSyBwFJ-toeTSg-cW3sH1QaUkupPwH...", // <-- ضع المفتاح الحقيقي الخاص بك هنا
  authDomain: "tumanina-54473.firebaseapp.com",
  projectId: "tumanina-54473",
  storageBucket: "tumanina-54473.firebasestorage.app",
  messagingSenderId: "646076102036",
  appId: "1:646076102036:web:6d55ffbbe0cc6215b6cb81"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const ADMIN_PASSWORD = "TumaNina2024"; 

let chart1Instance = null;
let chart2Instance = null;

// --- التنقل ---
function showIntro() { hideAll(); document.getElementById('intro-section').classList.remove('hidden'); }
function startSurvey() { hideAll(); document.getElementById('survey-section').classList.remove('hidden'); }
function showDashboardLogin() { hideAll(); document.getElementById('login-section').classList.remove('hidden'); }
function hideAll() { document.querySelectorAll('.container').forEach(el => el.classList.add('hidden')); }

function checkPassword() {
    if (document.getElementById('admin-password').value === ADMIN_PASSWORD) {
        document.getElementById('admin-password').value = '';
        hideAll(); document.getElementById('dashboard-section').classList.remove('hidden');
        updateDashboard();
    } else { alert("كلمة المرور غير صحيحة / Incorrect password"); }
}
function logout() { showIntro(); }

// --- إرسال البيانات ---
document.getElementById('anxiety-form').addEventListener('submit', async function(e) {
    e.preventDefault();
    const submitBtn = document.getElementById('submit-btn');
    submitBtn.innerText = "...";
    submitBtn.disabled = true;

    const getCheckedValues = (className) => Array.from(document.querySelectorAll('.' + className + ':checked')).map(cb => cb.value);

    const surveyData = {
        q1_level: document.getElementById('q1').value,
        q2_age: document.getElementById('q2').value,
        q3_heard: document.getElementById('q3').value,
        q4_common: document.getElementById('q4').value,
        q5_same: document.getElementById('q5').value,
        q6_causes: getCheckedValues('q6'),
        q7_exam_anxiety: document.getElementById('q7').value,
        q8_social_media: document.getElementById('q8').value,
        q9_symptoms: getCheckedValues('q9'),
        q10_impact: document.getElementById('q10').value,
        q11_speaking: document.getElementById('q11').value,
        q12_relationships: document.getElementById('q12').value,
        q13_coping: getCheckedValues('q13'),
        q14_support: document.getElementById('q14').value,
        date: firebase.firestore.FieldValue.serverTimestamp()
    };

    try {
        await db.collection("surveys").add(surveyData);
        alert("تم حفظ إجاباتك بنجاح! شكراً لك. \n Answers saved successfully!");
        document.getElementById('anxiety-form').reset();
        showIntro();
    } catch (error) {
        console.error("فشل الإرسال: ", error);
        alert("حدث خطأ أثناء الإرسال. تأكد من اتصالك بالإنترنت.");
    } finally {
        submitBtn.innerText = "✅ إرسال الأجوبة / Submit Answers";
        submitBtn.disabled = false;
    }
});

// --- لوحة التحكم ---
async function updateDashboard() {
    try {
        const snapshot = await db.collection("surveys").get();
        const total = snapshot.size;
        
        if (total === 0) {
            document.getElementById('dashboard-content').innerHTML = "<h2 style='text-align:center; padding:20px;'>لا توجد بيانات كافية حالياً / Not enough data yet.</h2>";
            return;
        }

        let counts = { q1:{}, q2:{}, q3:{}, q4:{}, q5:{}, q6:{}, q7:{}, q8:{}, q9:{}, q10:{}, q11:{}, q12:{}, q13:{}, q14:{} };
        const initCount = (obj, key) => { if(!obj[key]) obj[key] = 0; obj[key]++; };

        snapshot.forEach(doc => {
            const d = doc.data();
            initCount(counts.q1, d.q1_level); initCount(counts.q2, d.q2_age); initCount(counts.q3, d.q3_heard);
            initCount(counts.q4, d.q4_common); initCount(counts.q5, d.q5_same); initCount(counts.q7, d.q7_exam_anxiety);
            initCount(counts.q8, d.q8_social_media); initCount(counts.q10, d.q10_impact); initCount(counts.q11, d.q11_speaking);
            initCount(counts.q12, d.q12_relationships); initCount(counts.q14, d.q14_support);
            
            if(d.q6_causes) d.q6_causes.forEach(c => initCount(counts.q6, c));
            if(d.q9_symptoms) d.q9_symptoms.forEach(s => initCount(counts.q9, s));
            if(d.q13_coping) d.q13_coping.forEach(c => initCount(counts.q13, c));
        });

        const getPerc = (q, key) => counts[q][key] ? Math.round((counts[q][key] / total) * 100) : 0;

        // دالة مساعدة لبناء جدول مصغر باللغتين
        const table = (title, dataObj, labels) => {
            let html = `<div style="margin-bottom:15px; padding:10px; border:1px solid #e0e0e0; border-radius:8px; background:#fafafa;">
                        <h4 style="margin-bottom:8px; color:#2c3e50; font-size:14px;">${title}</h4>
                        <table style="width:100%; font-size:13px; border-collapse:collapse;">
                        <tr style="background:#e8f0fe; color:#333;"><th style="padding:4px; border:1px solid #ddd; text-align:right;">الخيار / Option</th><th style="padding:4px; border:1px solid #ddd; text-align:center;">العدد / Count</th><th style="padding:4px; border:1px solid #ddd; text-align:center;">النسبة / %</th></tr>`;
            for (const [key, count] of Object.entries(dataObj)) {
                html += `<tr><td style="padding:4px; border:1px solid #ddd; text-align:right;">${labels[key] || key}</td><td style="padding:4px; border:1px solid #ddd; text-align:center;">${count}</td><td style="padding:4px; border:1px solid #ddd; text-align:center; color:#4A90E2; font-weight:bold;">${Math.round((count/total)*100)}%</td></tr>`;
            }
            return html + `</table></div>`;
        };

        // 1. الإحصائيات العامة (كروت)
        let generalStats = `
        <div style="display:flex; gap:15px; margin-bottom:20px; flex-wrap:wrap;">
            <div style="flex:1; min-width:150px; background:linear-gradient(135deg, #4A90E2, #357ABD); color:white; padding:15px; border-radius:10px; text-align:center;">
                <h3 style="margin:0; font-size:16px;">👥 المشاركين / Total Participants</h3>
                <p style="font-size:32px; margin:5px 0 0 0; font-weight:bold;">${total}</p>
            </div>
            <div style="flex:1; min-width:150px; background:linear-gradient(135deg, #e74c3c, #c0392b); color:white; padding:15px; border-radius:10px; text-align:center;">
                <h3 style="margin:0; font-size:16px;">⚠️ التأثير الكثير / High Impact</h3>
                <p style="font-size:32px; margin:5px 0 0 0; font-weight:bold;">${getPerc('q10','lot')}%</p>
            </div>
        </div>`;

        // 2. الرسوم البيانية (دوائر وأعمدة)
        let chartsHTML = `
        <div style="display:flex; flex-wrap:wrap; gap:20px; margin-bottom:20px;">
            <div style="flex:1; min-width:280px; background:#fff; padding:15px; border-radius:10px; border:1px solid #e0e0e0;">
                <h4 style="text-align:center; color:#2c3e50; margin-bottom:10px;">🎯 الأسباب / Causes (Doughnut)</h4>
                <div style="position:relative; height:200px;"><canvas id="chartCauses"></canvas></div>
            </div>
            <div style="flex:1; min-width:280px; background:#fff; padding:15px; border-radius:10px; border:1px solid #e0e0e0;">
                <h4 style="text-align:center; color:#2c3e50; margin-bottom:10px;">🩺 الأعراض / Symptoms (Bar)</h4>
                <div style="position:relative; height:200px;"><canvas id="chartSymptoms"></canvas></div>
            </div>
        </div>`;

        // 3. التوصيات
        let recsAr = "<ul style='padding-right:20px; line-height:1.6;'>";
        let recsEn = "<ul style='padding-left:20px; line-height:1.6;'>";

        if(getPerc('q10','lot') > 50) {
            recsAr += "<li>🚨 <strong>تدخل عام عاجل:</strong> أكثر من نصف الطلاب يعانون بشدة.</li>";
            recsEn += "<li>🚨 <strong>General Urgent:</strong> Over half of students suffer severely.</li>";
        }
        if(getPerc('q6','academic') > 50) {
            recsAr += "<li>📚 <strong>سبب (الضغط الدراسي):</strong> يجب تقليل الواجبات وإعادة تنظيم جدول الامتحانات.</li>";
            recsEn += "<li>📚 <strong>Cause (Academic):</strong> Reduce homework and reorganize exams.</li>";
        }
        if(getPerc('q9','physical') > 50) {
            recsAr += "<li>🫁 <strong>عرض (جسدي):</strong> تدريب الطلاب على تمارين التنفس العميق.</li>";
            recsEn += "<li>🫁 <strong>Symptom (Physical):</strong> Train students on deep breathing.</li>";
        }
        if(getPerc('q14','strongly_agree') + getPerc('q14','agree') > 60) {
            recsAr += "<li>🏫 <strong>دعم (المؤسسة):</strong> إنشاء خلايا الاستماع والدعم النفسي داخل المدارس.</li>";
            recsEn += "<li>🏫 <strong>Support (Institution):</strong> Create listening and psychological support cells.</li>";
        }
        recsAr += "</ul>"; recsEn += "</ul>";

        let analysisSection = `
        <div style="background:#fff3cd; border-right:5px solid #f1c40f; padding:15px; border-radius:8px; margin-bottom:20px;">
            <h3 style="margin-bottom:10px; color:#856404;">🧠 التحليل والتوصيات / Analysis & Recommendations</h3>
            <div style="display:flex; flex-wrap:wrap; gap:20px;">
                <div style="flex:1; min-width:250px; direction:rtl; text-align:right;"><strong>التوصيات (عربي):</strong>${recsAr}</div>
                <div style="flex:1; min-width:250px; direction:ltr; text-align:left;"><strong>Recommendations (EN):</strong>${recsEn}</div>
            </div>
        </div>`;

        // 4. الإحصائيات المفصلة (جداول)
        let detailedStats = `
        <h3 style="margin-bottom:15px; border-bottom:2px solid #4A90E2; padding-bottom:5px;">📊 الإحصائيات المفصلة / Detailed Statistics</h3>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 15px;">
            ${table("1. المستوى الدراسي / Educational Level", counts.q1, { middle: "إعدادي / Middle", high: "ثانوي / High", uni: "جامعي / Uni" })}
            ${table("2. الفئة العمرية / Age Group", counts.q2, { under15: "أقل من 15 / Under 15", '15-18': "15-18", '19-22': "19-22", '23+': "23+" })}
            ${table("3. سمعت عن القلق؟ / Heard about anxiety?", counts.q3, { yes: "نعم / Yes", no: "لا / No", not_sure: "لست متأكداً / Not sure" })}
            ${table("4. القلق شائع؟ / Is anxiety common?", counts.q4, { yes: "نعم / Yes", no: "لا / No", sometimes: "أحياناً / Sometimes", not_sure: "لست متأكداً / Not sure" })}
            ${table("5. القلق = الاضطراب؟ / Normal = Disorder?", counts.q5, { yes: "نعم / Yes", no: "لا / No", dont_know: "لا أعرف / Don't know" })}
            ${table("6. الأسباب الرئيسية / Main Causes", counts.q6, { academic: "ضغط دراسي / Academic", family: "مشاكل أسرية / Family", social: "علاقات / Social", future: "المستقبل / Future", media: "التواصل / Media", financial: "مالية / Financial" })}
            ${table("7. الامتحانات تسبب القلق؟ / Exams cause anxiety?", counts.q7, { always: "دائماً / Always", often: "غالباً / Often", sometimes: "أحياناً / Sometimes", rarely: "نادراً / Rarely", never: "أبداً / Never" })}
            ${table("8. السوشيال ميديا تزيد القلق؟ / Social media increases anxiety?", counts.q8, { yes: "نعم / Yes", no: "لا / No", maybe: "ربما / Maybe" })}
            ${table("9. أعراض القلق / Anxiety Symptoms", counts.q9, { physical: "جسدية / Physical", psychological: "نفسية / Psych", behavioral: "سلوكية / Behav" })}
            ${table("10. التأثير على الدراسة / Impact on Study", counts.q10, { lot: "كثيراً / A lot", little: "قليلاً / A little", no: "لا / No", not_sure: "لست متأكداً / Not sure" })}
            ${table("11. القلق عند التحدث / Anxiety when speaking", counts.q11, { always: "دائماً / Always", often: "غالباً / Often", sometimes: "أحياناً / Sometimes", rarely: "نادراً / Rarely", never: "أبداً / Never" })}
            ${table("12. يؤثر على العلاقات؟ / Affects relationships?", counts.q12, { yes: "نعم / Yes", no: "لا / No", sometimes: "أحياناً / Sometimes", not_sure: "لست متأكداً / Not sure" })}
            ${table("13. ماذا تفعل عند القلق؟ / Coping Mechanisms", counts.q13, { study: "دراسة / Study", phone: "هاتف / Phone", sleep: "نوم / Sleep", exercise: "رياضة / Exercise" })}
            ${table("14. الدعم النفسي / Institutional Support", counts.q14, { strongly_agree: "أوافق بشدة / Strongly agree", agree: "أوافق / Agree", neutral: "محايد / Neutral", disagree: "لا أوافق / Disagree" })}
        </div>`;

        document.getElementById('dashboard-content').innerHTML = generalStats + chartsHTML + analysisSection + detailedStats;

        // رسم الرسوم البيانية باستخدام Chart.js
        setTimeout(() => {
            if(chart1Instance) chart1Instance.destroy();
            if(chart2Instance) chart2Instance.destroy();

            const ctx1 = document.getElementById('chartCauses').getContext('2d');
            chart1Instance = new Chart(ctx1, {
                type: 'doughnut',
                data: {
                    labels: ['ضغط دراسي / Academic', 'مشاكل أسرية / Family', 'علاقات / Social', 'مستقبل / Future', 'تواصل / Media', 'مالية / Financial'],
                    datasets: [{
                        data: [counts.q6.academic||0, counts.q6.family||0, counts.q6.social||0, counts.q6.future||0, counts.q6.media||0, counts.q6.financial||0],
                        backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40']
                    }]
                },
                options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: {size: 10} } } } }
            });

            const ctx2 = document.getElementById('chartSymptoms').getContext('2d');
            chart2Instance = new Chart(ctx2, {
                type: 'bar',
                data: {
                    labels: ['جسدية / Physical', 'نفسية / Psych', 'سلوكية / Behav'],
                    datasets: [{
                        label: 'العدد / Count',
                        data: [counts.q9.physical||0, counts.q9.psychological||0, counts.q9.behavioral||0],
                        backgroundColor: ['#2ECC71', '#3498DB', '#E74C3C'],
                        borderRadius: 5
                    }]
                },
                options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }
            });
        }, 100);

    } catch (error) {
        console.error("خطأ:", error);
        document.getElementById('dashboard-content').innerHTML = "<h2>تعذر الاتصال بقاعدة البيانات / Could not connect to database.</h2>";
    }
}

// --- تصدير PDF ---
function exportToPDF() {
    const element = document.getElementById('dashboard-section');
    
    alert("جاري تجهيز التقرير، يرجى الانتظار ثوانٍ... / Preparing PDF, please wait...");

    const opt = {
        margin:       [10, 10, 10, 10],
        filename:     'TumaNina_Report.pdf',
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { 
            scale: 2, 
            useCORS: true, 
            logging: false,
            scrollY: 0,
            windowWidth: document.documentElement.offsetWidth
        },
        jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak:    { mode: ['avoid-all', 'css', 'legacy'] }
    };

    const buttons = element.querySelectorAll('button');
    buttons.forEach(btn => btn.style.display = 'none');

    setTimeout(() => {
        html2pdf().set(opt).from(element).save().then(() => {
            buttons.forEach(btn => btn.style.display = 'block');
            alert("تم تحميل التقرير بنجاح! / Report downloaded successfully!");
        }).catch(err => {
            console.error("خطأ في التصدير:", err);
            buttons.forEach(btn => btn.style.display = 'block');
            alert("حدث خطأ أثناء التصدير. جرب مرة أخرى.");
        });
    }, 500); 
}

updateDashboard();