// js/app.js

// Import Firebase Functions
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { 
    getAuth, 
    onAuthStateChanged, 
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword,
    signOut,
    sendEmailVerification,
    sendPasswordResetEmail 
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";

import { 
    getFirestore,
    doc,
    setDoc,
    onSnapshot,
    updateDoc,
    increment,
    collection,
    collectionGroup,
    query,
    orderBy,
    limit,
    addDoc,
    getDocs,
    writeBatch
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// --- FIREBASE CONFIGURATION ---
const firebaseConfig = {
  apiKey: "AIzaSyClWsjzJ3ZSN5Un8evZZUOgjK4SFOMupzQ",
  authDomain: "rewardcycle-app.firebaseapp.com",
  projectId: "rewardcycle-app",
  storageBucket: "rewardcycle-app.appspot.com",
  messagingSenderId: "288645806495",
  appId: "1:288645806495:web:14b077dde7d49dc7a5e5aa",
  measurementId: "G-MYKJZPGEB3"
};
const appId = firebaseConfig.projectId;
const ADMIN_UID = "RzNmEpTlEqZvLupOIme5FIUvOya2";

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// DOM Elements
const authContainer = document.getElementById('auth-container');
const appContainer = document.getElementById('app-container');
const logoutButton = document.getElementById('logout-button');
const authError = document.getElementById('auth-error');
const pages = document.querySelectorAll('.page');
const navButtons = document.querySelectorAll('.nav-button');
const modal = document.getElementById('modal');
const reportModal = document.getElementById('report-modal');
const rewardsListContainer = document.getElementById('rewards-list');
const leaderboardList = document.getElementById('leaderboard-list');
const scanHistoryList = document.getElementById('scan-history-list');
const achievementsList = document.getElementById('achievements-list');
const adminSection = document.getElementById('admin-section');
const adminPageBtn = document.getElementById('admin-page-btn');
const adminReportsList = document.getElementById('admin-reports-list');

// State
let qrCodeScanner;
let map;
let currentUserData = null;
let binNameToReport = '';
let unsubscribeUserData, unsubscribeLeaderboard, unsubscribeScanHistory, unsubscribeAchievements, unsubscribeReports, unsubscribeWallet;

// Data
const binLocations = [ { lat: 51.5080, lng: -0.1281, name: "Trafalgar Square Bin" }, { lat: 51.5103, lng: -0.1300, name: "Leicester Square Bin" }, { lat: 51.5101, lng: -0.1342, name: "Piccadilly Circus Bin" }, { lat: 51.5154, lng: -0.1425, name: "Oxford Circus Station Bin" }, { lat: 51.5262, lng: -0.1501, name: "Regent's Park (Broad Walk)" }, { lat: 51.5028, lng: -0.1528, name: "Hyde Park Corner Bin" }, { lat: 51.4952, lng: -0.1439, name: "Victoria Station Bin" }, { lat: 51.5031, lng: -0.1123, name: "Waterloo Station Bin" }, { lat: 51.5046, lng: -0.0865, name: "London Bridge Station Bin" }, { lat: 51.5081, lng: -0.0760, name: "Tower of London Bin" }, { lat: 51.5138, lng: -0.0984, name: "St. Paul's Cathedral Bin" }, { lat: 51.5194, lng: -0.1270, name: "The British Museum Bin" }, { lat: 51.5076, lng: -0.0994, name: "Tate Modern Bin" }, { lat: 51.5055, lng: -0.0910, name: "Borough Market Bin" }, { lat: 51.5132, lng: -0.1390, name: "Carnaby Street Bin" }, { lat: 51.5150, lng: -0.1332, name: "Soho Square Garden Bin" }, { lat: 51.5067, lng: -0.1428, name: "Green Park Station Bin" }, { lat: 51.5072, lng: -0.1245, name: "Charing Cross Station Bin" }, { lat: 51.5060, lng: -0.1206, name: "Embankment Pier Bin" }, { lat: 51.5308, lng: -0.1238, name: "King's Cross Station Bin" } ];

const achievements = {
    first_scan: { name: 'First Scan!', icon: ' M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16', description: 'Make your first scan' },
    scan_10: { name: 'Recycling Regular', icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z', description: 'Make 10 scans' },
    scan_50: { name: 'Eco-Warrior', icon: 'M13 10V3L4 14h7v7l9-11h-7z', description: 'Make 50 scans' },
    points_1000: { name: 'Point Pioneer', icon: 'M5 3v4M3 5h4M6 17v4m-2-2h4m5-12v4m-2-2h4m6 4v4m-2-2h4M17 3l-1.5 1.5M5.25 5.25L3.75 3.75m10.5 10.5L12 12m5.25 5.25l-1.5-1.5M12 5.25L10.5 3.75M5.25 17l-1.5 1.5', description: 'Earn 1,000 points' }
};

const rewards = [
    { id: 'coffee', name: 'Free Coffee', provider: 'The Local Grind', cost: 250 },
    { id: 'groceries', name: '10% Off Groceries', provider: 'Corner Mart', cost: 500 },
    { id: 'cinema', name: 'Cinema Ticket', provider: 'Regal Cinemas', cost: 750 },
    { id: 'book', name: '£5 Book Voucher', provider: 'City Books', cost: 1000 }
];

// --- HELPER FUNCTIONS ---
function calculateLevel(points) {
    if (points >= 5000) return { title: "Eco Legend", color: "bg-purple-100 text-purple-800" };
    if (points >= 2500) return { title: "Planet Savior", color: "bg-red-100 text-red-800" };
    if (points >= 1000) return { title: "Green Guardian", color: "bg-orange-100 text-orange-800" };
    if (points >= 500)  return { title: "Recycling Scout", color: "bg-blue-100 text-blue-800" };
    if (points >= 100)  return { title: "Trash Tracker", color: "bg-green-100 text-green-800" };
    return { title: "Novice Recycler", color: "bg-gray-100 text-gray-800" };
}

function showModal({ title, body, confirmText = "Confirm", onConfirm, showCancel = true }) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = body;
    document.getElementById('modal-confirm-btn').textContent = confirmText;
    modal.style.display = 'flex';
    document.getElementById('modal-confirm-btn').onclick = () => { if(onConfirm) onConfirm(); modal.style.display = 'none'; };
    document.getElementById('modal-cancel-btn').style.display = showCancel ? 'inline-block' : 'none';
    document.getElementById('modal-cancel-btn').onclick = () => modal.style.display = 'none';
}

// --- AUTH STATE LISTENER (CORE LOGIC) ---
// --- AUTH STATE LISTENER (CORE LOGIC) ---
onAuthStateChanged(auth, user => {
    if (user && !user.isAnonymous) {
        // Logged In
        authContainer.classList.remove('active');
        appContainer.classList.add('active');
        document.getElementById('ai-chat-container').style.display = 'block';
        
        if (user.uid === ADMIN_UID) adminSection.style.display = 'block';
        else adminSection.style.display = 'none';
        
        initMap();
        map.locate({setView: true, maxZoom: 16});
        map.on('locationfound', e => {
            L.marker(e.latlng).addTo(map).bindPopup("You are here").openPopup();
            L.circle(e.latlng, e.accuracy / 2).addTo(map);
        });

        showPage('page-map');
        listenToUserData(user.uid);
        listenToScanHistory(user.uid);
        listenToAchievements(user.uid);
        
        // --- NEW: Start listening to the Wallet ---
        listenToWallet(user.uid); 

    } else {
        // Logged Out
        appContainer.classList.remove('active');
        authContainer.classList.add('active');
        document.getElementById('ai-chat-container').style.display = 'none';
        adminSection.style.display = 'none';
        stopScanner();
        
        // Cleanup Listeners
        if (unsubscribeUserData) unsubscribeUserData();
        if (unsubscribeLeaderboard) unsubscribeLeaderboard();
        if (unsubscribeScanHistory) unsubscribeScanHistory();
        if (unsubscribeAchievements) unsubscribeAchievements();
        if (unsubscribeReports) unsubscribeReports();
        
        // --- NEW: Stop listening to the Wallet ---
        if (unsubscribeWallet) unsubscribeWallet(); 
    }
});

// --- UI UPDATERS ---
function updateProfileUI(data) {
    if (!data) return;

    // 1. Basic Info
    document.getElementById('profile-name').textContent = data.name || 'User';
    const points = data.points || 0;
    document.getElementById('profile-points').textContent = points.toLocaleString();

    // 2. Rank Badge
    const rank = calculateLevel(points);
    const rankEl = document.getElementById('profile-rank-badge');
    if (rankEl) {
        rankEl.textContent = rank.title;
        rankEl.className = `inline-block px-2 py-1 rounded-full uppercase font-semibold tracking-wide mt-1 mb-1 ${rank.color}`;
    }

    // 3. Impact Metrics
    const bottles = Math.floor(points / 10);
    const co2 = (bottles * 0.05).toFixed(2);
    
    const bottleEl = document.getElementById('profile-bottles');
    const co2El = document.getElementById('profile-co2');
    if (bottleEl) bottleEl.textContent = bottles;
    if (co2El) co2El.textContent = `${co2} kg`;

    // 4. Joined Date
    if (data.joined) {
        const date = new Date(data.joined);
        const dateEl = document.getElementById('profile-joined-date');
        if (dateEl) dateEl.textContent = `Joined ${date.toLocaleDateString('default', { month: 'long', year: 'numeric' })}`;
    }
}

function renderRewards() {
    rewardsListContainer.innerHTML = '';
    const userPoints = currentUserData?.points || 0;
    
    // --- NEW: Update Points on the Rewards Page ---
    const rewardsPointsEl = document.getElementById('rewards-page-points');
    if (rewardsPointsEl) rewardsPointsEl.textContent = userPoints.toLocaleString();
    // ----------------------------------------------

    rewards.forEach(reward => {
        const canAfford = userPoints >= reward.cost;
        const buttonClass = canAfford ? 'bg-amber-500 hover:bg-amber-600 text-white' : 'bg-gray-300 text-gray-500 cursor-not-allowed';
        const rewardEl = document.createElement('div');
        rewardEl.className = 'bg-white p-4 rounded-lg shadow-md border flex justify-between items-center';
        rewardEl.innerHTML = `<div><h3 class="font-bold text-lg">${reward.name}</h3><p class="text-gray-600 text-sm">${reward.provider}</p></div><button data-reward-id="${reward.id}" class="redeem-btn font-semibold py-2 px-4 rounded-lg transition-colors ${buttonClass}" ${!canAfford ? 'disabled' : ''}>${reward.cost} pts</button>`;
        rewardsListContainer.appendChild(rewardEl);
    });
}


// --- EVENT LISTENERS ---
// Auth Forms
document.getElementById('signup').addEventListener('submit', async e => {
    e.preventDefault();
    authError.textContent = '';
    const email = document.getElementById('signup-email').value;
    const password = document.getElementById('signup-password').value;
    const name = document.getElementById('signup-name').value;

    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        await setDoc(doc(db, `artifacts/${appId}/users/${user.uid}/profile`, 'data'), { name: name, email: email, points: 0, joined: new Date().toISOString() });
        await sendEmailVerification(user);
        await signOut(auth);
        showModal({ title: 'Verification Sent!', body: `We have sent a verification email to <b>${email}</b>. Please check your inbox.`, confirmText: 'OK', showCancel: false, onConfirm: () => toggleAuthForms() });
    } catch (error) { authError.textContent = getFriendlyAuthError(error.code); }
});

document.getElementById('login').addEventListener('submit', async e => {
    e.preventDefault();
    authError.textContent = '';
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        if (!userCredential.user.emailVerified) {
            await signOut(auth);
            showModal({ title: 'Email Not Verified', body: 'Please verify your email address first.', confirmText: 'OK', showCancel: false });
        }
    } catch (error) { authError.textContent = getFriendlyAuthError(error.code); }
});

logoutButton.addEventListener('click', () => signOut(auth));

// Navigation
window.showPage = (pageId) => {
    stopScanner();
    pages.forEach(p => p.classList.remove('active'));
    document.getElementById(pageId)?.classList.add('active');
    if (pageId === 'page-map') setTimeout(() => map?.invalidateSize(), 1);
    else if (pageId === 'page-scan') startScanner();
    else if (pageId === 'page-leaderboard') listenToLeaderboard();
    else if (pageId === 'page-admin') listenToReports();
    navButtons.forEach(b => b.classList.toggle('text-teal-600', b.getAttribute('onclick').includes(pageId)));
    navButtons.forEach(b => b.classList.toggle('text-gray-500', !b.getAttribute('onclick').includes(pageId)));
};

window.toggleAuthForms = () => {
    authError.textContent = '';
    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');
    if (loginForm.style.display === 'none') {
        loginForm.style.display = 'block';
        signupForm.style.display = 'none';
    } else {
        loginForm.style.display = 'none';
        signupForm.style.display = 'block';
    }
};

// Password Reset
const forgotPass = document.getElementById('forgot-password-link');
if(forgotPass) {
    forgotPass.addEventListener('click', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        if (!email) {
            showModal({ title: 'Email Required', body: 'Please type your email address in the Email box above.', confirmText: 'OK', showCancel: false });
            return;
        }
        showModal({ title: 'Reset Password?', body: `Send reset link to <b>${email}</b>?`, confirmText: 'Yes', showCancel: true, onConfirm: async () => {
            try { await sendPasswordResetEmail(auth, email); showModal({ title: 'Email Sent', body: 'Check your inbox.', confirmText: 'OK', showCancel: false }); } 
            catch (error) { showModal({ title: 'Error', body: 'Could not send email.', confirmText: 'OK', showCancel: false }); }
        }});
    });
}

// Rewards
rewardsListContainer.addEventListener('click', e => {
    if (e.target?.classList.contains('redeem-btn')) redeemReward(e.target.dataset.rewardId);
});

async function redeemReward(rewardId) {
    const reward = rewards.find(r => r.id === rewardId);
    if (!reward || !currentUserData || currentUserData.points < reward.cost) return;
    
    showModal({ title: 'Confirm Purchase', body: `Spend ${reward.cost} points on ${reward.name}?`, showCancel: true, onConfirm: async () => {
        try {
            const couponCode = `REW-${Math.floor(1000 + Math.random() * 9000)}`; // Generates code like REW-4921
            const batch = writeBatch(db);
            
            // 1. Deduct points from profile
            const userRef = doc(db, `artifacts/${appId}/users/${auth.currentUser.uid}/profile`, 'data');
            batch.update(userRef, { points: increment(-reward.cost) });
            
            // 2. Save the coupon to the user's Wallet collection
            const walletRef = doc(collection(db, `artifacts/${appId}/users/${auth.currentUser.uid}/wallet`));
            batch.set(walletRef, {
                rewardName: reward.name,
                provider: reward.provider,
                code: couponCode,
                purchasedAt: new Date()
            });

            // Commit both actions at the same time
            await batch.commit();
            
            showModal({ title: 'Success!', body: `Added to your Wallet! <br><br> <span class="bg-gray-100 p-2 rounded font-mono font-bold tracking-widest">${couponCode}</span>`, confirmText: 'Awesome', showCancel: false });
        } catch (e) { 
            console.error(e);
            showModal({ title: 'Error', body: 'Transaction failed.', confirmText: 'OK', showCancel: false }); 
        }
    }});
}

// --- NEW: Listen to the user's purchased coupons ---
function listenToWallet(uid) {
    unsubscribeWallet = onSnapshot(query(collection(db, `artifacts/${appId}/users/${uid}/wallet`), orderBy('purchasedAt', 'desc')), snapshot => {
        const walletList = document.getElementById('wallet-list');
        if (!walletList) return;
        
        walletList.innerHTML = snapshot.empty ? '<div class="text-center text-gray-400 text-sm italic py-4">Your wallet is empty. Redeem a reward above!</div>' : '';
        
        snapshot.forEach(docSnap => {
            const walletItem = docSnap.data();
            const el = document.createElement('div');
            // Creates a beautiful gradient ticket
            el.className = 'bg-gradient-to-r from-teal-500 to-teal-700 p-4 rounded-lg shadow-md text-white flex justify-between items-center';
            el.innerHTML = `
                <div>
                    <p class="font-bold text-lg">${walletItem.rewardName}</p>
                    <p class="text-xs opacity-80">${walletItem.provider}</p>
                </div>
                <div class="bg-white text-teal-800 font-mono font-bold px-3 py-1 rounded shadow-inner">
                    ${walletItem.code}
                </div>
            `;
            walletList.appendChild(el);
        });
    });
}

// Scanning
function startScanner() {
    if (!qrCodeScanner) qrCodeScanner = new Html5Qrcode("qr-reader");
    document.getElementById('scan-result').textContent = "Starting camera...";
    qrCodeScanner.start({ facingMode: "environment" }, { fps: 10, qrbox: { width: 250, height: 250 } }, onScanSuccess, () => {})
    .catch(() => document.getElementById('scan-result').textContent = "Error: Could not start camera.");
}
function stopScanner() { if (qrCodeScanner && qrCodeScanner.isScanning) qrCodeScanner.stop(); }

async function onScanSuccess(decodedText) {
    stopScanner();
    
    // --- DEMO MODE: ACCEPT ANY QR CODE ---
    const scannedName = "Demo Bin (Any QR)"; 
    
    try {
        const now = new Date();
        let newStreak = 1;
        let pointsToAdd = 10; // Base points

        // --- STREAK LOGIC (BULLETPROOF DATE CHECK) ---
        if (currentUserData && currentUserData.lastScanDate) {
            // Safely convert the date whether it's a Firebase Timestamp or a normal JS Date
            const lastScanRaw = currentUserData.lastScanDate;
            const lastScan = typeof lastScanRaw.toDate === 'function' ? lastScanRaw.toDate() : new Date(lastScanRaw);
            
            const today = new Date().setHours(0,0,0,0);
            const lastDate = new Date(lastScan).setHours(0,0,0,0);
            const diffTime = Math.abs(today - lastDate);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 

            if (diffDays === 1) {
                newStreak = (currentUserData.streak || 0) + 1;
                if (newStreak % 5 === 0) pointsToAdd += 50; 
            } else if (diffDays === 0) {
                newStreak = currentUserData.streak || 1;
            } else {
                newStreak = 1;
            }
        }

        const currentTotalPoints = currentUserData?.points || 0;
        const newTotalPoints = currentTotalPoints + pointsToAdd;

        // 1. Update Database
        await updateDoc(doc(db, `artifacts/${appId}/users/${auth.currentUser.uid}/profile`, 'data'), { 
            points: increment(pointsToAdd),
            streak: newStreak,
            lastScanDate: now
        });

        // 2. Save scan to history
        await addDoc(collection(db, `artifacts/${appId}/users/${auth.currentUser.uid}/scans`), { 
            location: scannedName, 
            points: pointsToAdd, 
            timestamp: now 
        });
        
        // 3. Trigger Confetti
        if (typeof confetti !== 'undefined') {
            confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 }, colors: ['#0d9488', '#fbbf24', '#ffffff'], disableForReducedMotion: true });
        }
        
        // 4. Check Achievements (This will now work because of the new Firebase rules!)
        const scansSnapshot = await getDocs(collection(db, `artifacts/${appId}/users/${auth.currentUser.uid}/scans`));
        await checkAndAwardAchievements(auth.currentUser.uid, scansSnapshot.size, newTotalPoints);
        
        // 5. Show Success Message
        let successMsg = `<span class="text-green-600 font-bold text-lg">Congratulations! 🎉<br>You reached ${newTotalPoints} points!</span>`;
        if (newStreak > 1 && pointsToAdd > 10) {
            successMsg += `<br><span class="text-orange-500 font-bold mt-2 inline-block">🔥 ${newStreak} Day Streak Bonus!</span>`;
        }
        
        document.getElementById('scan-result').innerHTML = successMsg;
        setTimeout(() => showPage('page-profile'), 3500);

    } catch (error) { 
        console.error("Scan error: ", error); 
        // If it fails again, check your browser console (F12) to see exactly why!
        document.getElementById('scan-result').textContent = "Error awarding points. Please try again."; 
    }
}
// Achievements
async function checkAndAwardAchievements(userId, scanCount, newPoints) {
    const achievementsRef = collection(db, `artifacts/${appId}/users/${userId}/achievements`);
    const snapshot = await getDocs(achievementsRef);
    const unlockedIds = snapshot.docs.map(d => d.id);
    const batch = writeBatch(db);
    let awarded = null;

    const checks = [
        { id: 'first_scan', unlocked: scanCount >= 1 },
        { id: 'scan_10', unlocked: scanCount >= 10 },
        { id: 'scan_50', unlocked: scanCount >= 50 },
        { id: 'points_1000', unlocked: newPoints >= 1000 }
    ];

    checks.forEach(c => {
        if (c.unlocked && !unlockedIds.includes(c.id)) {
            batch.set(doc(db, `artifacts/${appId}/users/${userId}/achievements`, c.id), { awardedAt: new Date() });
            awarded = achievements[c.id];
        }
    });

    if (awarded) {
        await batch.commit();
        showModal({ title: 'Achievement Unlocked!', body: `<div class="text-yellow-500"><svg class="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="${awarded.icon}"></path></svg></div><p class="text-xl font-bold mt-2">${awarded.name}</p>`, confirmText: 'Awesome!', showCancel: false });
    }
}

function renderAchievements(unlockedIds) {
    achievementsList.innerHTML = '';
    for (const id in achievements) {
        const isUnlocked = unlockedIds.includes(id);
        const el = document.createElement('div');
        el.className = 'badge';
        el.innerHTML = `<div class="p-2 rounded-full ${isUnlocked ? 'text-yellow-500' : 'text-gray-300 opacity-50'}"><svg class="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="${achievements[id].icon}"></path></svg></div><p class="text-xs font-semibold mt-1 ${isUnlocked ? 'text-gray-800' : 'text-gray-400'}">${achievements[id].name}</p>`;
        achievementsList.appendChild(el);
    }
}

// Map & Reporting
function initMap() {
    if (map) { map.invalidateSize(); return; }
    map = L.map('map').setView([51.5072, -0.1276], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);
    binLocations.forEach(bin => {
        L.marker([bin.lat, bin.lng]).addTo(map).bindPopup(`<div class="text-center"><b class="text-lg">${bin.name}</b><br><button class="bg-blue-500 hover:bg-blue-600 text-white text-xs font-bold py-1 px-3 mt-2 rounded-lg" onclick="window.openReportModal('${bin.name}')">Report Issue</button></div>`);
    });
}

window.openReportModal = (name) => {
    binNameToReport = name;
    document.getElementById('report-modal-title').textContent = `Report Issue at ${name}`;
    document.getElementById('report-error').textContent = '';
    reportModal.style.display = 'flex';
};

document.getElementById('report-submit-btn').addEventListener('click', async () => {
    const issue = document.querySelector('input[name="issue"]:checked');
    if (!issue) { document.getElementById('report-error').textContent = 'Select an issue.'; return; }
    try {
        await addDoc(collection(db, `artifacts/${appId}/reports`), { binName: binNameToReport, issueType: issue.value, timestamp: new Date(), reporterId: auth.currentUser.uid, reporterName: currentUserData.name, status: 'new' });
        reportModal.style.display = 'none';
        showModal({ title: 'Report Submitted', body: 'Thank you!', confirmText: 'OK', showCancel: false });
    } catch (e) { document.getElementById('report-error').textContent = 'Error submitting report.'; }
});
document.getElementById('report-cancel-btn').addEventListener('click', () => reportModal.style.display = 'none');

// Listeners
function listenToUserData(uid) {
    unsubscribeUserData = onSnapshot(doc(db, `artifacts/${appId}/users/${uid}/profile`, 'data'), doc => { if (doc.exists()) { currentUserData = doc.data(); updateProfileUI(currentUserData); renderRewards(); } });
}
function listenToLeaderboard() {
    unsubscribeLeaderboard = onSnapshot(query(collectionGroup(db, 'profile'), orderBy('points', 'desc')), snapshot => {
        leaderboardList.innerHTML = snapshot.empty ? 'No users.' : '';
        snapshot.forEach((doc) => {
           const u = doc.data();
           const div = document.createElement('div');
           div.className = 'bg-white p-3 rounded-lg shadow-sm flex items-center justify-between';
           div.innerHTML = `<span class="font-bold">${u.name}</span><span class="text-teal-600 font-bold">${u.points} pts</span>`;
           leaderboardList.appendChild(div);
        });
    });
}
function listenToScanHistory(uid) {
    unsubscribeScanHistory = onSnapshot(query(collection(db, `artifacts/${appId}/users/${uid}/scans`), orderBy('timestamp', 'desc'), limit(20)), s => {
        scanHistoryList.innerHTML = s.empty ? '<div class="text-center text-gray-500">No scans yet.</div>' : '';
        s.forEach(d => {
            const sc = d.data();
            const el = document.createElement('div');
            el.className = 'bg-white p-3 rounded-lg shadow-sm flex justify-between';
            el.innerHTML = `<div><p class="font-semibold">${sc.location}</p><p class="text-xs text-gray-500">${sc.timestamp.toDate().toLocaleDateString()}</p></div><div class="text-green-600 font-bold">+${sc.points}</div>`;
            scanHistoryList.appendChild(el);
        });
    });
}
function listenToAchievements(uid) {
    unsubscribeAchievements = onSnapshot(collection(db, `artifacts/${appId}/users/${uid}/achievements`), s => renderAchievements(s.docs.map(d => d.id)));
}
// --- UPGRADED ADMIN REPORTS LOGIC ---
function listenToReports() {
    if (unsubscribeReports) unsubscribeReports();
    
    // Listen to the reports collection
    const reportsRef = collection(db, `artifacts/${appId}/reports`);
    const q = query(reportsRef, orderBy('timestamp', 'desc'));

    unsubscribeReports = onSnapshot(q, (snapshot) => {
        adminReportsList.innerHTML = '';
        let hasActiveReports = false;

        snapshot.forEach(docSnap => {
            const report = docSnap.data();
            const reportId = docSnap.id; // We need the ID to update it later!
            
            // Only show reports that are 'new' (Hide resolved ones)
            if (report.status === 'resolved') return; 

            hasActiveReports = true;
            const date = report.timestamp.toDate();
            const formattedDate = date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

            const reportEl = document.createElement('div');
            reportEl.className = 'bg-white p-4 rounded-lg shadow-sm border-l-4 border-red-500 flex justify-between items-center';
            reportEl.innerHTML = `
                <div class="flex-grow">
                    <p class="font-bold text-gray-800">${report.issueType}</p>
                    <p class="text-sm text-gray-600">at <span class="font-semibold">${report.binName}</span></p>
                    <p class="text-xs text-gray-500 mt-1">Reported by ${report.reporterName} on ${formattedDate}</p>
                </div>
                <button data-report-id="${reportId}" class="resolve-btn bg-green-500 hover:bg-green-600 text-white text-xs font-bold py-2 px-4 rounded-lg transition-colors ml-4 shadow-sm">
                    Resolve
                </button>
            `;
            adminReportsList.appendChild(reportEl);
        });

        // Show a nice message if there are no active reports
        if (!hasActiveReports) {
            adminReportsList.innerHTML = '<div class="text-center py-8 text-gray-500 font-medium">No active reports. Great job, team!</div>';
        }
    });
}
// --- HANDLE "RESOLVE" CLICKS ---
adminReportsList.addEventListener('click', async (e) => {
    // Check if the thing they clicked was a resolve button
    if (e.target?.classList.contains('resolve-btn')) {
        const reportId = e.target.dataset.reportId;
        
        try {
            // Find the specific report document in the database
            const reportRef = doc(db, `artifacts/${appId}/reports`, reportId);
            
            // Update its status to 'resolved'
            await updateDoc(reportRef, { status: 'resolved' });
            
            // The onSnapshot listener above will automatically remove it from the screen!
        } catch (error) {
            console.error("Error resolving report:", error);
            alert("Could not resolve the report. Please try again.");
        }
    }
});
// Admin Access
adminPageBtn.addEventListener('click', () => showPage('page-admin'));

// Utility
function getFriendlyAuthError(code) {
    if (code === 'auth/invalid-email') return 'Invalid email.';
    if (code === 'auth/user-not-found') return 'No account found.';
    if (code === 'auth/wrong-password') return 'Wrong password.';
    return code;
}

// AI Chat Integration
const aiFab = document.getElementById('ai-fab');
const aiChatModal = document.getElementById('ai-chat-modal');
const aiChatCloseBtn = document.getElementById('ai-chat-close-btn');
const aiChatLog = document.getElementById('ai-chat-log');
const aiChatForm = document.getElementById('ai-chat-form');
const aiChatInput = document.getElementById('ai-chat-input');

let chatHistory = [];
const systemPrompt = `You are Eco, a friendly and helpful AI assistant for the RewardCycle web application.`;

function addMessageToLog(sender, text) {
    const messageEl = document.createElement('div');
    messageEl.className = `chat-message ${sender === 'user' ? 'user-message' : 'assistant-message'}`;
    messageEl.textContent = text;
    aiChatLog.appendChild(messageEl);
    setTimeout(() => { aiChatLog.scrollTop = aiChatLog.scrollHeight; }, 50);
}

function showTypingIndicator() {
    const typingEl = document.createElement('div');
    typingEl.id = 'typing-indicator';
    typingEl.className = 'chat-message assistant-message';
    typingEl.innerHTML = '<span class="animate-pulse">Eco is typing...</span>';
    aiChatLog.appendChild(typingEl);
    aiChatLog.scrollTop = aiChatLog.scrollHeight;
}

function removeTypingIndicator() {
    const indicator = document.getElementById('typing-indicator');
    if (indicator) indicator.remove();
}
async function getAiResponse() {
    showTypingIndicator();
    const apiKey = "AIzaSyDz8G1rwuQjxbSwZlLbY7ShCsd7-9LRbH8"; 
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
    
    // FIX: The Google REST API strictly requires an underscore here!
    const payload = {
        contents: chatHistory,
        system_instruction: { parts: [{ text: systemPrompt }] },
    };

    try {
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        // This will now print the exact reason to the console if it fails again
        if (!response.ok) {
            const errorData = await response.json();
            console.error("Google API Rejected the request:", errorData);
            throw new Error(`API error: ${response.statusText}`);
        }

        const result = await response.json();
        const assistantResponse = result.candidates?.[0]?.content?.parts?.[0]?.text;
        
        removeTypingIndicator();
        if (assistantResponse) {
            addMessageToLog('assistant', assistantResponse);
            chatHistory.push({ role: 'model', parts: [{ text: assistantResponse }] });
        } else {
            addMessageToLog('assistant', "Sorry, I couldn't generate a response. Please try again.");
        }
    } catch (error) {
        console.error("AI Assistant Error:", error);
        removeTypingIndicator();
        addMessageToLog('assistant', "Sorry, there was a problem connecting to the assistant.");
    }
}
aiFab.addEventListener('click', () => {
    aiChatModal.classList.toggle('active');
    if (aiChatModal.classList.contains('active') && aiChatLog.children.length === 0) {
         setTimeout(() => {
            const welcomeMessage = "Hello! I'm Eco. How can I help you with the RewardCycle app?";
            addMessageToLog('assistant', welcomeMessage);
         }, 300);
    }
});

aiChatCloseBtn.addEventListener('click', () => aiChatModal.classList.remove('active'));

aiChatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const userInput = aiChatInput.value.trim();
    if (!userInput) return;

    if(chatHistory.length === 0) {
         chatHistory.push({ role: 'user', parts: [{ text: "Start." }]});
         chatHistory.push({ role: 'model', parts: [{ text: "Hello! I'm Eco." }]});
    }

    addMessageToLog('user', userInput);
    chatHistory.push({ role: 'user', parts: [{ text: userInput }] });
    aiChatInput.value = '';
    getAiResponse();
});