const firebaseConfig = {
  apiKey: "AIzaSyBwFJ-toeTSg-cW3sH1QaUkppwHG-KJWA",
  authDomain: "tumanina-54473.firebaseapp.com",
  projectId: "tumanina-54473",
  storageBucket: "tumanina-54473.firebasestorage.app",
  messagingSenderId: "646076102036",
  appId: "1:646076102036:web:6d55ffbbe0cc6215b6cb81",
  measurementId: "G-WTGXHB1FJ2"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const ADMIN_PASSWORD = "TumaNina2024"; 

let chart1Instance = null;
let chart2Instance = null;

const valueLabelPlugin = {
    id: 'valueLabelPlugin',
    afterDatasetsDraw(chart) {
        const { ctx } = chart;
        ctx.save();
        const dataset = chart.data.datasets[0];
        const total = dataset.data.reduce((a, b) => a + b, 0);

        if (chart.config.type === 'doughnut') {
            chart.getDatasetMeta(0).data.forEach((datapoint, index) => {
                const value = dataset.data[index];
                if (value === 0) return;
                const percent = Math.round((value / total) * 100) + '%';
                const { x, y } = datapoint.tooltipPosition();
                ctx.fillStyle = '#fff';
                ctx.font = 'bold 12px Arial';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(percent, x, y);
            });
        } else if (chart.config.type === 'bar') {
            chart.getDatasetMeta(0).data.forEach((datapoint, index) => {
                const value = dataset.data[index];
                const percent = Math.round((value / total) * 100) + '%';
                const { x, y } = datapoint.tooltipPosition();
                ctx.fillStyle = '#333';
                ctx.font = 'bold 14px Arial'; // تكبير الخط قليلاً
                ctx.textAlign = 'center';
                ctx.textBaseline = 'bottom';
                ctx.fillText(percent, x, y - 5);
            });
        }
        ctx.restore();
    }
};

function showIntro() { hideAll(); document.getElementById('intro-section').classList.remove('hidden'); }
function startSurvey() { hideAll(); document.getElementById('survey-section').classList.remove('hidden'); }
function showDashboardLogin() { hideAll(); document.getElementById('login-section').classList.remove('hidden'); }
function hideAll() { document.querySelectorAll('.container').forEach(el => el.classList.add('hidden')); }

function checkPassword() {
    if (document.getElementById('admin-password').value === ADMIN_PASSWORD) {
        document.getElementById('admin-password').value = '';
        hideAll(); document.getElementById('dashboard-section').classList.remove('hidden');
        updateDashboard();
    } else { alert("Incorrect password!"); }
}
function logout() { showIntro(); }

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
        alert("Answers saved successfully!");
        document.getElementById('anxiety-form').reset();
        showIntro();
    } catch (error) {
        console.error("Error: ", error);
        alert("Failed to submit. Check your internet connection.");
    } finally {
        submitBtn.innerText = "✅ Submit Answers";
        submitBtn.disabled = false;
    }
});

async function updateDashboard() {
    try {
        const snapshot = await db.collection("surveys").get();
        const total = snapshot.size;
        
        if (total === 0) {
            document.getElementById('dashboard-content').innerHTML = "<h2 style='text-align:center; padding:20px;'>Not enough data yet.</h2>";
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
        
        const getTop = (dataObj) => {
            let max = 0, topKey = "";
            for (const [key, count] of Object.entries(dataObj)) {
                if (count > max) { max = count; topKey = key; }
            }
            return { key: topKey, perc: Math.round((max / total) * 100) };
        };

        const table = (title, dataObj, labels, analysisText) => {
            let html = `<div style="margin-bottom:15px; padding:10px; border:1px solid #e0e0e0; border-radius:8px; background:#fafafa; direction:ltr; text-align:left;">
                        <h4 style="margin-bottom:8px; color:#2c3e50; font-size:14px;">${title}</h4>
                        <table style="width:100%; font-size:13px; border-collapse:collapse;">
                        <tr style="background:#e8f0fe; color:#333;">
                            <th style="padding:4px; border:1px solid #ddd;">Option</th>
                            <th style="padding:4px; border:1px solid #ddd; text-align:center;">Count</th>
                            <th style="padding:4px; border:1px solid #ddd; text-align:center;">%</th>
                        </tr>`;
            for (const [key, count] of Object.entries(dataObj)) {
                html += `<tr>
                            <td style="padding:4px; border:1px solid #ddd;">${labels[key] || key}</td>
                            <td style="padding:4px; border:1px solid #ddd; text-align:center;">${count}</td>
                            <td style="padding:4px; border:1px solid #ddd; text-align:center; color:#4A90E2; font-weight:bold;">${Math.round((count/total)*100)}%</td>
                         </tr>`;
            }
            html += `</table>
                     <div style="margin-top:10px; padding:8px; background:#e8f4f8; border-left:3px solid #4A90E2; font-size:12px; color:#333; border-radius:3px;">
                        <strong>💡 Analysis:</strong> ${analysisText}
                     </div></div>`;
            return html;
        };

        const topQ1 = getTop(counts.q1); const topQ2 = getTop(counts.q2);
        const topQ3 = getTop(counts.q3); const topQ4 = getTop(counts.q4);
        const topQ5 = getTop(counts.q5); const topCauses = getTop(counts.q6);
        const topQ7 = getTop(counts.q7); const topQ8 = getTop(counts.q8);
        const topSymptoms = getTop(counts.q9); const topQ10 = getTop(counts.q10);
        const topQ11 = getTop(counts.q11); const topQ12 = getTop(counts.q12);
        const topQ13 = getTop(counts.q13); const topQ14 = getTop(counts.q14);

        let generalStats = `
        <div style="display:flex; gap:15px; margin-bottom:20px; flex-wrap:wrap; direction:ltr;">
            <div style="flex:1; min-width:150px; background:linear-gradient(135deg, #4A90E2, #357ABD); color:white; padding:15px; border-radius:10px; text-align:center;">
                <h3 style="margin:0; font-size:16px;">👥 Total Participants</h3>
                <p style="font-size:32px; margin:5px 0 0 0; font-weight:bold;">${total}</p>
                <p style="font-size:12px; margin-top:5px; color:#eee;">Valid responses collected so far.</p>
            </div>
            <div style="flex:1; min-width:150px; background:linear-gradient(135deg, #e74c3c, #c0392b); color:white; padding:15px; border-radius:10px; text-align:center;">
                <h3 style="margin:0; font-size:16px;">⚠️ High Impact</h3>
                <p style="font-size:32px; margin:5px 0 0 0; font-weight:bold;">${getPerc('q10','lot')}%</p>
                <div style="margin-top:10px; padding:8px; background:rgba(255,255,255,0.2); border-radius:5px; font-size:12px; text-align:left;">
                    <strong>💡 Analysis:</strong> ${getPerc('q10','lot') > 30 ? 'A significant portion of students report high impact on academic performance, indicating an urgent need for support.' : 'The impact is currently moderate, but continuous monitoring is recommended.'}
                </div>
            </div>
        </div>`;

        let chartsHTML = `
        <div style="display:flex; flex-wrap:wrap; gap:20px; margin-bottom:20px; direction:ltr;">
            <div style="flex:1; min-width:280px; background:#fff; padding:15px; border-radius:10px; border:1px solid #e0e0e0;">
                <h4 style="text-align:left; color:#2c3e50; margin-bottom:10px;">🎯 Main Causes (Doughnut)</h4>
                <div style="position:relative; height:220px;"><canvas id="chartCauses"></canvas></div>
                <div style="margin-top:15px; padding:10px; background:#e8f4f8; border-left:3px solid #4A90E2; font-size:12px; color:#333; border-radius:3px;">
                    <strong>💡 Analysis:</strong> The most common cause identified is <b>${topCauses.key}</b> (${topCauses.perc}%), highlighting the main stressor for students.
                </div>
            </div>
            <div style="flex:1; min-width:280px; background:#fff; padding:15px; border-radius:10px; border:1px solid #e0e0e0;">
                <h4 style="text-align:left; color:#2c3e50; margin-bottom:10px;">🩺 Symptoms (Bar)</h4>
                <div style="position:relative; height:220px;"><canvas id="chartSymptoms"></canvas></div>
                <div style="margin-top:15px; padding:10px; background:#e8f4f8; border-left:3px solid #4A90E2; font-size:12px; color:#333; border-radius:3px;">
                    <strong>💡 Analysis:</strong> The most reported symptoms are <b>${topSymptoms.key}</b> (${topSymptoms.perc}%), indicating how anxiety primarily manifests.
                </div>
            </div>
        </div>`;

        let recsList = [
            "📚 <strong>Academic Support:</strong> Reduce homework load and reorganize exam schedules to alleviate academic pressure.",
            "🏫 <strong>Institutional Support:</strong> Establish listening cells and psychological support units within schools and universities.",
            "🧘 <strong>Stress Management:</strong> Integrate mindfulness, deep breathing, and relaxation exercises into the daily curriculum.",
            "🗣️ <strong>Family Involvement:</strong> Conduct workshops for parents to help them recognize signs of anxiety and support their children effectively.",
            "📱 <strong>Digital Wellbeing:</strong> Run awareness campaigns on the impact of excessive social media use on mental health and sleep.",
            "🧭 <strong>Career Guidance:</strong> Organize orientation sessions to reduce fear of the future and career-related uncertainty.",
            "🤝 <strong>Peer Support:</strong> Create student-led support groups where peers can share experiences and coping strategies.",
            "🏃 <strong>Physical Activity:</strong> Encourage regular exercise and sports as a natural outlet for stress and physical symptoms.",
            "⏱️ <strong>Time Management:</strong> Provide training on study skills and time management to reduce last-minute exam anxiety.",
            "📊 <strong>Continuous Monitoring:</strong> Use this app's data to regularly monitor anxiety trends and adjust interventions accordingly."
        ];
        
        let recsEn = "<ul style='padding-left:20px; line-height:1.8; direction:ltr; text-align:left;'>" + recsList.map(r => `<li>${r}</li>`).join('') + "</ul>";

        let analysisSection = `
        <div style="background:#fff3cd; border-left:5px solid #f1c40f; padding:15px; border-radius:8px; margin-bottom:20px; direction:ltr; text-align:left;">
            <h3 style="margin-bottom:10px; color:#856404;">🧠 Overall Recommendations (10 Actions)</h3>
            <div>${recsEn}</div>
        </div>`;

        let detailedStats = `
        <h3 style="margin-bottom:15px; border-bottom:2px solid #4A90E2; padding-bottom:5px; text-align:left; direction:ltr;">📊 Detailed Statistics & Analysis</h3>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 15px; direction:ltr;">
            ${table("1. Educational Level", counts.q1, { middle: "Middle School", high: "High School", uni: "University" }, `The majority are from <b>${topQ1.key}</b> (${topQ1.perc}%), showing the survey resonates with this group.`)}
            ${table("2. Age Group", counts.q2, { under15: "Under 15", '15-18': "15-18", '19-22': "19-22", '23+': "23+" }, `Most common age group is <b>${topQ2.key}</b> (${topQ2.perc}%).`)}
            ${table("3. Heard about anxiety?", counts.q3, { yes: "Yes", no: "No", not_sure: "Not sure" }, `<b>${topQ3.perc}%</b> answered '${topQ3.key}', showing ${topQ3.perc > 70 ? 'high' : 'moderate'} awareness.`)}
            ${table("4. Is anxiety common?", counts.q4, { yes: "Yes", no: "No", sometimes: "Sometimes", not_sure: "Not sure" }, `Most respondents (<b>${topQ4.perc}%</b>) believe anxiety is <b>${topQ4.key}</b>.`)}
            ${table("5. Normal = Disorder?", counts.q5, { yes: "Yes", no: "No", dont_know: "Don't know" }, `<b>${topQ5.perc}%</b> chose '${topQ5.key}', reflecting their understanding.`)}
            ${table("6. Main Causes", counts.q6, { academic: "Academic Pressure", family: "Family Issues", social: "Social Relationships", future: "Fear of Future", media: "Social Media", financial: "Financial Difficulties" }, `Primary cause is <b>${topCauses.key}</b> (${topCauses.perc}%), highlighting the biggest stressor.`)}
            ${table("7. Exams cause anxiety?", counts.q7, { always: "Always", often: "Often", sometimes: "Sometimes", rarely: "Rarely", never: "Never" }, `Highest response was '<b>${topQ7.key}</b>' (${topQ7.perc}%), confirming exam anxiety.`)}
            ${table("8. Social media increases anxiety?", counts.q8, { yes: "Yes", no: "No", maybe: "Maybe" }, `<b>${topQ8.perc}%</b> selected '<b>${topQ8.key}</b>' regarding social media impact.`)}
            ${table("9. Anxiety Symptoms", counts.q9, { physical: "Physical", psychological: "Psychological", behavioral: "Behavioral" }, `Most reported symptoms are <b>${topSymptoms.key}</b> (${topSymptoms.perc}%).`)}
            ${table("10. Impact on Study", counts.q10, { lot: "A lot", little: "A little", no: "No", not_sure: "Not sure" }, `<b>${topQ10.perc}%</b> state anxiety affects studies '<b>${topQ10.key}</b>'.`)}
            ${table("11. Anxiety when speaking", counts.q11, { always: "Always", often: "Often", sometimes: "Sometimes", rarely: "Rarely", never: "Never" }, `In public speaking, majority (<b>${topQ11.perc}%</b>) feel anxious '<b>${topQ11.key}</b>'.`)}
            ${table("12. Affects relationships?", counts.q12, { yes: "Yes", no: "No", sometimes: "Sometimes", not_sure: "Not sure" }, `<b>${topQ12.perc}%</b> believe anxiety affects relationships '<b>${topQ12.key}</b>'.`)}
            ${table("13. Coping Mechanisms", counts.q13, { study: "Study", phone: "Phone", sleep: "Sleep", exercise: "Exercise" }, `Most common coping mechanism is <b>${topQ13.key}</b> (${topQ13.perc}%).`)}
            ${table("14. Institutional Support", counts.q14, { strongly_agree: "Strongly agree", agree: "Agree", neutral: "Neutral", disagree: "Disagree" }, `<b>${topQ14.perc}%</b> '<b>${topQ14.key}</b>' that institutions should provide support.`)}
        </div>`;

        document.getElementById('dashboard-content').innerHTML = generalStats + chartsHTML + analysisSection + detailedStats;

        setTimeout(() => {
            if(chart1Instance) chart1Instance.destroy();
            if(chart2Instance) chart2Instance.destroy();

            const ctx1 = document.getElementById('chartCauses').getContext('2d');
            chart1Instance = new Chart(ctx1, {
                type: 'doughnut',
                data: {
                    labels: ['Academic Pressure', 'Family Issues', 'Social Relationships', 'Fear of Future', 'Social Media', 'Financial Difficulties'],
                    datasets: [{
                        data: [counts.q6.academic||0, counts.q6.family||0, counts.q6.social||0, counts.q6.future||0, counts.q6.media||0, counts.q6.financial||0],
                        backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40']
                    }]
                },
                options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: {size: 10} } } } },
                plugins: [valueLabelPlugin]
            });

            const ctx2 = document.getElementById('chartSymptoms').getContext('2d');
            chart2Instance = new Chart(ctx2, {
                type: 'bar',
                data: {
                    labels: ['Physical', 'Psychological', 'Behavioral'],
                    datasets: [{
                        label: 'Count',
                        data: [counts.q9.physical||0, counts.q9.psychological||0, counts.q9.behavioral||0],
                        backgroundColor: ['#2ECC71', '#3498DB', '#E74C3C'],
                        borderRadius: 5
                    }]
                },
                options: { 
                    responsive: true, 
                    maintainAspectRatio: false, 
                    layout: { padding: { top: 30 } }, // <-- هذه الإضافة لحل مشكلة اختفاء النسبة فوق العمود
                    plugins: { legend: { display: false } }, 
                    scales: { y: { beginAtZero: true, ticks: { stepSize: 10 } } } 
                },
                plugins: [valueLabelPlugin]
            });
        }, 100);

    } catch (error) {
        console.error("Error:", error);
        document.getElementById('dashboard-content').innerHTML = "<h2>Could not connect to database.</h2>";
    }
}

function exportToPDF() {
    const element = document.getElementById('dashboard-section');
    alert("Preparing PDF... Please wait a moment.");
    const opt = {
        margin:       [10, 10, 10, 10],
        filename:     'TumaNina_Report_EN.pdf',
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true, logging: false, scrollY: 0, windowWidth: document.documentElement.offsetWidth },
        jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak:    { mode: ['avoid-all', 'css', 'legacy'] }
    };
    const buttons = element.querySelectorAll('button');
    buttons.forEach(btn => btn.style.display = 'none');
    setTimeout(() => {
        html2pdf().set(opt).from(element).save().then(() => {
            buttons.forEach(btn => btn.style.display = 'block');
            alert("PDF Downloaded Successfully!");
        }).catch(err => {
            buttons.forEach(btn => btn.style.display = 'block');
            alert("Error exporting PDF.");
        });
    }, 500); 
}

updateDashboard();
