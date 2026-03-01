// ======================
// SERVICE DURATIONS
// ======================

const serviceDuration = {
    Cleaning: 60,
    Consultation: 30,
    Extraction: 120,
    Braces: 60
};

// ======================
// DATABASE
// ======================

function getAppointments(){
    return JSON.parse(localStorage.getItem("appointments")) || [];
}

function saveAppointments(data){
    localStorage.setItem("appointments", JSON.stringify(data));
}

function logActivity(text){
    let logs = JSON.parse(localStorage.getItem("logs")) || [];
    logs.push({ text, date: new Date().toLocaleString() });
    localStorage.setItem("logs", JSON.stringify(logs));
}

// ======================
// TIME UTILITIES
// ======================

function calculateEndTime(time, duration){
    let [h,m] = time.split(":").map(Number);
    let date = new Date();
    date.setHours(h);
    date.setMinutes(m + duration);
    return date.toTimeString().slice(0,5);
}

function isOverlapping(date, start, duration){
    let end = calculateEndTime(start, duration);
    let appointments = getAppointments();

    for(let app of appointments){
        if(app.date !== date) continue;
        if(app.status === "CANCELLED") continue;

        let existingStart = app.time;
        let existingEnd = app.endTime;

        if(start < existingEnd && end > existingStart){
            return true;
        }
    }
    return false;
}

// ======================
// RESERVATION
// ======================

const form = document.getElementById("appointmentForm");

if(form){
form.addEventListener("submit", function(e){
    e.preventDefault();

    const name = nameInput.value;
    const age = ageInput.value;
    const contact = contactInput.value;
    const service = serviceInput.value;
    const date = dateInput.value;
    const time = timeInput.value;

    if(time >= "12:00" && time < "13:00"){
        message.innerText = "Lunch break 12PM to 1PM";
        return;
    }

    let duration = serviceDuration[service];
    let endTime = calculateEndTime(time, duration);

    if(isOverlapping(date, time, duration)){
        message.innerText = "Schedule overlaps with existing appointment";
        return;
    }

    let data = getAppointments();

    data.push({
    id: Date.now(),
    name,
    age,
    contact,
    service,
    duration,
    date,
    time,
    endTime,
    status: "PENDING",
    paymentHistory: [],       // stores all payments [{method, amount, date}]
    total: service === "Braces" ? 5000 : 1000,
    paid: 0,                  // total paid
    balance: service === "Braces" ? 5000 : 1000, // remaining balance
    createdAt: Date.now()
    });

    saveAppointments(data);
    logActivity("New appointment: " + name);
    message.innerText = "Reservation submitted successfully";
    form.reset();

    loadCalendarHome();
});
}

// ======================
// CALENDAR HOME
// ======================

function loadCalendarHome(){
    let div = document.getElementById("calendarView");
    if(!div) return;

    let today = new Date().toISOString().split("T")[0];
    let appointments = getAppointments()
        .filter(a=>a.date===today && a.status!=="CANCELLED")
        .sort((a,b)=>a.time.localeCompare(b.time));

    div.innerHTML = "<h3>Today's Schedule</h3>";

    if(appointments.length===0){
        div.innerHTML += "No appointments today";
        return;
    }

    appointments.forEach(app=>{
        div.innerHTML += `
        <div class="schedule-item">
        ${app.time} - ${app.endTime} |
        ${app.name} |
        ${app.service} |
        ${app.status}
        </div>
        `;
    });
}

loadCalendarHome();

// ======================
// ADMIN LOGIN
// ======================

let currentRole=null;

function login(){
    if(username.value==="dentist" && password.value==="123"){
        currentRole="DENTIST";
    }
    else if(username.value==="reception" && password.value==="123"){
        currentRole="RECEPTIONIST";
    }
    else{
        alert("Invalid login");
        return;
    }

    loginSection.style.display="none";
    dashboard.style.display="block";
    showSection("appointments");
}

// ======================
// NAVIGATION
// ======================

function showSection(section){

    appointmentsSection.style.display="none";
    calendarSection.style.display="none";
    logsSection.style.display="none";
    dailySection.style.display="none";
    financialSection.style.display="none";

    if(section==="appointments"){
        appointmentsSection.style.display="block";
        loadAppointmentsAdmin();
    }

    if(section==="calendar"){
        calendarSection.style.display="block";
        loadCalendarAdmin();
    }

    if(section==="logs"){
        logsSection.style.display="block";
        loadLogs();
    }

    if(section==="daily"){
        dailySection.style.display="block";
        loadDailyReport();
    }

    if(section==="financial"){
    financialSection.style.display="block";
    loadFinancialReport();
}
}

// ======================
// ADMIN APPOINTMENTS
// ======================

function loadAppointmentsAdmin(){
    let div = document.getElementById("appointmentsSection");

    let appointments = getAppointments()
        .sort((a,b)=>a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

    div.innerHTML="<h2>All Appointments</h2>";

    appointments.forEach(app=>{
    div.innerHTML+=`
    <div class="card">
    ${app.date} ${app.time}-${app.endTime}<br>
    ${app.name} | ${app.service}<br>
    Status: ${app.status}<br>
    Total: ${app.total} | Paid: ${app.paid} | Balance: ${app.balance}<br>

    <button onclick="confirm(${app.id})">Confirm</button>
    <button onclick="reschedule(${app.id})">Reschedule</button>
    <button onclick="cancelAppointment(${app.id})">Cancel</button>
    <button onclick="promptPayment(${app.id})">Add Payment</button>
    <button onclick="applyCancellationPolicy(${app.id}, 'NO_SHOW')">No-Show</button>
    </div>
    `;
    });
}

// ======================
// NEXT PATIENT LOGIC
// ======================

function loadDailyReport(){
    let div=document.getElementById("dailySection");

    let today=new Date().toISOString().split("T")[0];
    let nowTime=new Date().toTimeString().slice(0,5);

    let todays=getAppointments()
        .filter(a=>a.date===today && a.status!=="CANCELLED")
        .sort((a,b)=>a.time.localeCompare(b.time));

    let next = todays.find(a=>a.time>=nowTime);

    div.innerHTML="<h2>Daily Report</h2>";

    if(next){
        div.innerHTML+=`
        <div class="next-patient">
        Next Patient: ${next.name}<br>
        Service: ${next.service}<br>
        Time: ${next.time} - ${next.endTime}
        </div>
        `;
    }

    div.innerHTML+="<h3>Today's Full Schedule</h3>";

    todays.forEach(app=>{
        div.innerHTML+=`
        <div class="schedule-item">
        ${app.time}-${app.endTime} |
        ${app.name} |
        ${app.service} |
        ${app.status}
        </div>
        `;
    });
}

// ======================
// ADMIN CALENDAR
// ======================

function loadCalendarAdmin(){
    let div=document.getElementById("calendarSection");
    let data=getAppointments();

    div.innerHTML="<h2>Clinic Calendar</h2>";

    data.sort((a,b)=>a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

    data.forEach(app=>{
        div.innerHTML+=`
        <div class="schedule-item">
        ${app.date} ${app.time}-${app.endTime} |
        ${app.name} |
        ${app.status}
        </div>
        `;
    });
}

// ======================
// LOGS
// ======================

function loadLogs(){
    let div=document.getElementById("logsSection");
    let logs=JSON.parse(localStorage.getItem("logs"))||[];

    div.innerHTML="<h2>Activity Logs</h2>";

    logs.forEach(log=>{
        div.innerHTML+=`
        <div class="schedule-item">
        ${log.date} | ${log.text}
        </div>
        `;
    });
}

// ======================
// ACTIONS
// ======================

function confirm(id){
    let data=getAppointments();
    data.forEach(a=>{
        if(a.id===id){
            a.status="CONFIRMED";
            logActivity("Confirmed: "+a.name);
        }
    });
    saveAppointments(data);
    loadAppointmentsAdmin();
}

function reschedule(id){
    let newDate=prompt("New date YYYY-MM-DD");
    let newTime=prompt("New time HH:MM");

    let data=getAppointments();
    data.forEach(a=>{
        if(a.id===id){
            a.date=newDate;
            a.time=newTime;
            a.endTime=calculateEndTime(newTime,a.duration);
            a.status="RESCHEDULED";
            logActivity("Rescheduled: "+a.name);
        }
    });
    saveAppointments(data);
    loadAppointmentsAdmin();
}

function cancelAppointment(id){
    let data=getAppointments();
    data.forEach(a=>{
        if(a.id===id){
            a.status="CANCELLED";
            logActivity("Cancelled: "+a.name);
        }
    });
    saveAppointments(data);
    loadAppointmentsAdmin();
}

function logout(){
    dashboard.style.display="none";
    loginSection.style.display="block";
}

function goHome(){
    window.location.href="index.html";
}

function addPayment(id, amount, method){
    let data = getAppointments();
    data.forEach(a => {
        if(a.id === id){
            amount = Number(amount);
            a.paymentHistory.push({
                method: method,
                amount: amount,
                date: new Date().toLocaleString()
            });
            a.paid += amount;
            a.balance = a.total - a.paid;
            logActivity(`Payment added: ${a.name} paid ${amount} via ${method}`);
        }
    });
    saveAppointments(data);
    loadAppointmentsAdmin(); // refresh admin view
}

function applyCancellationPolicy(id, type="CANCELLED"){
    let data = getAppointments();
    data.forEach(a=>{
        if(a.id === id){
            if(type === "NO_SHOW"){
                // e.g., charge 50% of total as no-show fee
                let fee = Math.round(a.total * 0.5);
                a.paymentHistory.push({method: "No-Show Fee", amount: fee, date: new Date().toLocaleString()});
                a.paid += fee;
                a.balance = a.total - a.paid;
                logActivity(`No-Show applied: ${a.name} charged ${fee}`);
            }
            a.status = type;
        }
    });
    saveAppointments(data);
    loadAppointmentsAdmin();
}

function promptPayment(id){
    let amount = prompt("Enter payment amount:");
    if(!amount || isNaN(amount)) return alert("Invalid amount");

    let method = prompt("Enter payment method (Cash / GCash):", "Cash");
    if(!method) return alert("Payment cancelled");

    addPayment(id, amount, method);
}

function loadFinancialReport(){
    let div = document.getElementById("dailySection"); // reuse daily section
    let data = getAppointments();

    let totalCollected = 0;
    let totalPending = 0;
    let methodSummary = {};

    data.forEach(a=>{
        totalCollected += a.paid;
        totalPending += a.balance;

        a.paymentHistory.forEach(p=>{
            if(!methodSummary[p.method]) methodSummary[p.method] = 0;
            methodSummary[p.method] += p.amount;
        });
    });

    div.innerHTML="<h2>Financial Report</h2>";
    div.innerHTML+=`<p>Total Collected: ${totalCollected}</p>`;
    div.innerHTML+=`<p>Total Pending: ${totalPending}</p>`;
    div.innerHTML+="<h3>Payments by Method</h3>";

    for(let method in methodSummary){
        div.innerHTML+=`<p>${method}: ${methodSummary[method]}</p>`;
    }
}