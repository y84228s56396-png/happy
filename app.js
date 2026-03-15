document.addEventListener('DOMContentLoaded', () => {
    // --- UI Elements ---
    const categorySelect = document.getElementById('category-select');
    const foodSelect = document.getElementById('food-select');
    const servingInput = document.getElementById('serving-input');
    const servingUnit = document.getElementById('serving-unit');
    const selectedFoodInfo = document.getElementById('selected-food-info');
    const form = document.getElementById('add-food-form');
    
    const foodListEl = document.getElementById('food-list');
    const totalCaloriesEl = document.getElementById('total-calories');
    const emptyStateEl = document.getElementById('empty-state');
    const clearAllBtn = document.getElementById('clear-all-btn');
    const exportPdfBtn = document.getElementById('export-pdf-btn');
    const circlePath = document.querySelector('.circle');
    const bmrDisplay = document.getElementById('bmr-display');
    const warningContainer = document.getElementById('warning-container');
    const advicePanel = document.getElementById('nurse-advice-panel');
    const adviceText = document.getElementById('nurse-advice-text');
    
    // AI Scanner Elements
    const scanPhotoBtn = document.getElementById('scan-photo-btn');
    const photoUploadInput = document.getElementById('photo-upload-input');
    const aiScanModal = document.getElementById('ai-scan-modal');
    const closeScanModalBtn = document.getElementById('close-scan-modal-btn');
    const scanImagePreview = document.getElementById('scan-image-preview');
    const scannerOverlay = document.getElementById('scanner-overlay');
    const scanResultsContainer = document.getElementById('scan-results-container');
    const scanDetectedItems = document.getElementById('scan-detected-items');
    const scanTotalCalories = document.getElementById('scan-total-calories');
    const addScannedItemsBtn = document.getElementById('add-scanned-items-btn');
    
    // Date & Settings Elements
    const currentDateDisplay = document.getElementById('current-date-display');
    const prevDateBtn = document.getElementById('prev-date-btn');
    const nextDateBtn = document.getElementById('next-date-btn');
    const settingsBtn = document.getElementById('settings-btn');
    const settingsModal = document.getElementById('settings-modal');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const bmrForm = document.getElementById('bmr-form');
    const userSelector = document.getElementById('user-selector'); // Added userSelector

    // --- State Variables ---
    let currentDate = new Date();
    let currentUser = localStorage.getItem('currentUser') || 'user1'; // Default User, load from localStorage
    let trendChartInstance = null; // Store chart instance
    
    // --- Data Migration for old versions ---
    // Migrate old 'multiDayCalorieLog' to 'calorieLogs_user1'
    if(localStorage.getItem('multiDayCalorieLog') && !localStorage.getItem('calorieLogs_user1')) {
        localStorage.setItem('calorieLogs_user1', localStorage.getItem('multiDayCalorieLog'));
        localStorage.removeItem('multiDayCalorieLog');
    }
    // Migrate old 'calorieBMRGoal' to 'calorieBMRGoal_user1'
    if(localStorage.getItem('calorieBMRGoal') && !localStorage.getItem('calorieBMRGoal_user1')) {
        localStorage.setItem('calorieBMRGoal_user1', localStorage.getItem('calorieBMRGoal'));
        localStorage.removeItem('calorieBMRGoal');
    }
    // Migrate old 'userProfile' to 'userProfile_user1'
    if(localStorage.getItem('userProfile') && !localStorage.getItem('userProfile_user1')) {
        localStorage.setItem('userProfile_user1', localStorage.getItem('userProfile'));
        localStorage.removeItem('userProfile');
    }

    let allLogs = JSON.parse(localStorage.getItem(`calorieLogs_${currentUser}`)) || {};
    let dailyGoal = parseInt(localStorage.getItem(`calorieBMRGoal_${currentUser}`)) || 2000;
    
    // Convert old structure to new structure if it exists (this block seems to be for a different old structure)
    // Keeping it as per original, but it might be redundant with the new migration above.
    const oldLog = localStorage.getItem('calorieLog');
    if (oldLog && Object.keys(allLogs).length === 0) {
        const todayStr = getDateString(new Date());
        allLogs[todayStr] = JSON.parse(oldLog);
        localStorage.removeItem('calorieLog');
        saveLogs(); // Changed saveData to saveLogs
    }

    // --- Date Logic ---
    function getDateString(dateObj) { // Renamed getLocalDateString to getDateString
        // e.g. "2026-03-15"
        const year = dateObj.getFullYear();
        const month = String(dateObj.getMonth() + 1).padStart(2, '0');
        const day = String(dateObj.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    function updateDateDisplay() { // Renamed updateDateDisplay to updateDisplay
        const dateStr = getDateString(currentDate);
        const todayStr = getDateString(new Date());
        
        if (dateStr === todayStr) {
            currentDateDisplay.textContent = `${dateStr} (今天)`;
        } else {
            currentDateDisplay.textContent = dateStr;
        }
        
        renderLog(); // Re-render log for the new date
    }

    prevDateBtn.addEventListener('click', () => {
        currentDate.setDate(currentDate.getDate() - 1);
        updateDateDisplay(); // Changed updateDisplay
    });

    nextDateBtn.addEventListener('click', () => {
        currentDate.setDate(currentDate.getDate() + 1);
        updateDateDisplay(); // Changed updateDisplay
    });

    // --- Modal & BMR Logic ---
    bmrDisplay.textContent = dailyGoal;

    settingsBtn.addEventListener('click', () => {
        settingsModal.classList.remove('hidden');
        loadUserProfile(); // Load profile when opening settings
        calculateAndUpdateBMRPreview();
    });

    closeModalBtn.addEventListener('click', () => {
        settingsModal.classList.add('hidden');
    });
    
    // Close when clicking outside of modal
    settingsModal.addEventListener('click', (e) => {
        if (e.target === settingsModal) {
            settingsModal.classList.add('hidden');
        }
    });

    const bmrInputs = ['gender', 'age', 'height', 'weight', 'activity'];
    bmrInputs.forEach(id => {
        document.getElementById(id).addEventListener('input', calculateAndUpdateBMRPreview);
    });

    function calculateAndUpdateBMRPreview() {
        const gender = document.getElementById('gender').value;
        const age = parseFloat(document.getElementById('age').value) || 0;
        const h = parseFloat(document.getElementById('height').value) || 0;
        const w = parseFloat(document.getElementById('weight').value) || 0;
        const activity = parseFloat(document.getElementById('activity').value) || 1.2;

        let bmr = 0;
        if (gender === 'male') {
            bmr = (10 * w) + (6.25 * h) - (5 * age) + 5;
        } else {
            bmr = (10 * w) + (6.25 * h) - (5 * age) - 161;
        }
        
        const tdee = bmr * activity;

        document.getElementById('calc-bmr').textContent = Math.round(bmr);
        document.getElementById('calc-tdee').textContent = Math.round(tdee);
    }

    bmrForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const tdeeStr = document.getElementById('calc-tdee').textContent;
        if(tdeeStr !== '--') {
            dailyGoal = parseInt(tdeeStr);
            localStorage.setItem(`calorieBMRGoal_${currentUser}`, dailyGoal); // Suffixed key
            bmrDisplay.textContent = dailyGoal;
            
            // Re-render UI to update circle percentage based on new BMR
            renderLog(); 
            settingsModal.classList.add('hidden');
            
            // Save inputs for next time
            const profileData = {};
            bmrInputs.forEach(id => { profileData[id] = document.getElementById(id).value; });
            
            // Save health conditions
            profileData['cond-diabetes'] = document.getElementById('cond-diabetes').checked;
            profileData['cond-hypertension'] = document.getElementById('cond-hypertension').checked;
            profileData['cond-cholesterol'] = document.getElementById('cond-cholesterol').checked;
            profileData['cond-kidney'] = document.getElementById('cond-kidney').checked;
            
            // Save custom user name
            const customNameInput = document.getElementById('custom-user-name').value.trim();
            profileData['custom-name'] = customNameInput;
            
            localStorage.setItem(`userProfile_${currentUser}`, JSON.stringify(profileData));
            
            // Update dropdown display if name changed
            updateUserDropdownNames();
        }
    });
    
    // Updates the text in the user selector dropdown based on saved profiles
    function updateUserDropdownNames() {
        const defaultNames = {
            'user1': '👨 成員 1 (User 1)',
            'user2': '👩 成員 2 (User 2)',
            'user3': '👦 成員 3 (User 3)',
            'user4': '👧 成員 4 (User 4)',
            'user5': '👴👵 成員 5 (User 5)'
        };
        
        Array.from(userSelector.options).forEach(option => {
            const userId = option.value;
            const profile = JSON.parse(localStorage.getItem(`userProfile_${userId}`));
            
            if (profile && profile['custom-name']) {
                // Keep the icon if possible, or just replace entire text. simple replacement:
                // We extract the icon part if they didn't provide one.
                const iconMatch = defaultNames[userId].match(/^[^\s]+/);
                const icon = iconMatch ? iconMatch[0] : '';
                option.textContent = `${icon} ${profile['custom-name']}`;
            } else {
                option.textContent = defaultNames[userId];
            }
        });
    }

    // Load saved profile
    function loadUserProfile() {
        const savedProfile = JSON.parse(localStorage.getItem(`userProfile_${currentUser}`)); // Suffixed key
        // Reset defaults first
        bmrInputs.forEach(id => { 
            let el = document.getElementById(id);
            if(el.tagName === 'INPUT' || el.tagName === 'SELECT') el.value = el.getAttribute('value') || ''; // Added SELECT
        });
        document.getElementById('cond-diabetes').checked = false;
        document.getElementById('cond-hypertension').checked = false;
        document.getElementById('cond-cholesterol').checked = false;
        document.getElementById('cond-kidney').checked = false;
        document.getElementById('custom-user-name').value = '';

        if(savedProfile) {
            bmrInputs.forEach(id => { 
                if(savedProfile[id]) document.getElementById(id).value = savedProfile[id]; 
            });
            if(savedProfile['cond-diabetes']) document.getElementById('cond-diabetes').checked = true;
            if(savedProfile['cond-hypertension']) document.getElementById('cond-hypertension').checked = true;
            if(savedProfile['cond-cholesterol']) document.getElementById('cond-cholesterol').checked = true;
            if(savedProfile['cond-kidney']) document.getElementById('cond-kidney').checked = true;
            if(savedProfile['custom-name']) document.getElementById('custom-user-name').value = savedProfile['custom-name'];
        }
    }
    
    // Switch User Logic
    userSelector.addEventListener('change', (e) => {
        currentUser = e.target.value;
        localStorage.setItem('currentUser', currentUser); // Save current user selection
        allLogs = JSON.parse(localStorage.getItem(`calorieLogs_${currentUser}`)) || {}; // Load logs for new user
        dailyGoal = parseInt(localStorage.getItem(`calorieBMRGoal_${currentUser}`)) || 2000; // Load goal for new user
        bmrDisplay.textContent = dailyGoal; // Update BMR display
        loadUserProfile(); // Load profile for new user
        updateDateDisplay(); // Update display for new user (renamed from updateDisplay)
        initOrUpdateChart(); // Update chart for the new user
    });

    // Initial load
    updateUserDropdownNames();
    userSelector.value = currentUser; // Set selector to current user
    loadUserProfile();
    
    // --- Chart Logic ---
    function initOrUpdateChart() {
        const ctx = document.getElementById('calorieTrendChart').getContext('2d');
        
        // Prepare data for the last 7 days including today
        const labels = [];
        const dataCals = [];
        const dataGoals = [];
        
        for (let i = 6; i >= 0; i--) {
            let d = new Date(currentDate);
            d.setDate(d.getDate() - i);
            let dateKey = getDateString(d);
            labels.push(d.getDate() + '日');
            
            let dayTotal = 0;
            if (allLogs[dateKey]) {
                allLogs[dateKey].forEach(item => dayTotal += item.calories);
            }
            dataCals.push(dayTotal);
            dataGoals.push(dailyGoal);
        }

        if (trendChartInstance) {
            trendChartInstance.data.labels = labels;
            trendChartInstance.data.datasets[0].data = dataCals;
            trendChartInstance.data.datasets[1].data = dataGoals;
            trendChartInstance.update();
        } else {
            Chart.defaults.color = '#cbd5e1';
            Chart.defaults.font.family = "'Inter', sans-serif";
            
            trendChartInstance = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: labels,
                    datasets: [
                        {
                            label: '攝取熱量',
                            data: dataCals,
                            borderColor: '#6366f1',
                            backgroundColor: 'rgba(99, 102, 241, 0.2)',
                            borderWidth: 3,
                            fill: true,
                            tension: 0.4
                        },
                        {
                            label: '每日上限 (BMR)',
                            data: dataGoals,
                            borderColor: '#ef4444',
                            borderWidth: 2,
                            borderDash: [5, 5],
                            fill: false,
                            pointRadius: 0
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        y: {
                            beginAtZero: true,
                            grid: { color: 'rgba(255, 255, 255, 0.1)' }
                        },
                        x: {
                            grid: { display: false }
                        }
                    },
                    plugins: {
                        legend: { position: 'top', labels: { color: '#f8fafc' } }
                    }
                }
            });
        }
    }
    // --- Food Selection Logic ---
    function initDropdowns() {
        for (const category in foodDatabase) {
            const option = document.createElement('option');
            option.value = category;
            option.textContent = category;
            categorySelect.appendChild(option);
        }
    }

    categorySelect.addEventListener('change', (e) => {
        const category = e.target.value;
        const foods = foodDatabase[category];
        
        foodSelect.innerHTML = '<option value="" disabled selected>請選擇食物...</option>';
        foodSelect.disabled = false;
        
        foods.forEach(food => {
            const option = document.createElement('option');
            option.value = food.id;
            option.dataset.name = food.name;
            option.dataset.calories = food.calories;
            option.dataset.unit = food.unit;
            option.dataset.serving = food.defaultServing;
            option.textContent = food.name;
            foodSelect.appendChild(option);
        });

        selectedFoodInfo.style.display = 'none';
        servingInput.value = 1;
        servingUnit.textContent = '份';
    });

    foodSelect.addEventListener('change', (e) => {
        const option = e.target.selectedOptions[0];
        servingInput.value = option.dataset.serving;
        servingUnit.textContent = option.dataset.unit;
        updateFoodInfoPanel();
    });

    servingInput.addEventListener('input', updateFoodInfoPanel);

    function updateFoodInfoPanel() {
        if (!foodSelect.value) return;
        const option = foodSelect.selectedOptions[0];
        const calsPerUnit = parseFloat(option.dataset.calories);
        const serving = parseFloat(servingInput.value) || 0;
        const totalCals = Math.round(calsPerUnit * serving);
        
        selectedFoodInfo.querySelector('.info-calories').textContent = `約 ${totalCals} 大卡`;
        selectedFoodInfo.querySelector('.info-details').textContent = `(${calsPerUnit} 大卡 / 1 ${option.dataset.unit})`;
        selectedFoodInfo.style.display = 'block';
    }

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!foodSelect.value) return;
        
        const option = foodSelect.selectedOptions[0];
        const serving = parseFloat(servingInput.value);
        if (serving <= 0) return;

        const totalCals = Math.round(parseFloat(option.dataset.calories) * serving);

        const newEntry = {
            id: Date.now().toString(),
            name: option.dataset.name,
            serving: serving,
            unit: option.dataset.unit,
            calories: totalCals,
            timestamp: new Date().getTime(),
            details: `${serving} ${option.dataset.unit}` // Added for CSV export
        };

        const currentKey = getDateString(currentDate); // Changed getLocalDateString to getDateString
        if(!allLogs[currentKey]) allLogs[currentKey] = [];
        
        allLogs[currentKey].push(newEntry);
        saveLogs(); // Changed saveData to saveLogs
        renderLog();
        resetForm();
    });

    function resetForm() {
        foodSelect.value = '';
        servingInput.value = 1;
        selectedFoodInfo.style.display = 'none';
        categorySelect.focus();
    }

    window.removeItem = function(id) {
        const currentKey = getDateString(currentDate); // Changed getLocalDateString to getDateString
        if(allLogs[currentKey]) {
            allLogs[currentKey] = allLogs[currentKey].filter(item => item.id !== id);
            saveLogs(); // Changed saveData to saveLogs
            renderLog();
        }
    }

    clearAllBtn.addEventListener('click', () => {
        const currentKey = getDateString(currentDate); // Changed getLocalDateString to getDateString
        if (!allLogs[currentKey] || allLogs[currentKey].length === 0) return;
        if(confirm('確定要清空此日的所有紀錄嗎？')) {
            allLogs[currentKey] = [];
            saveLogs(); // Changed saveData to saveLogs
            renderLog();
        }
    });

    // --- PDF Export Logic ---
    exportPdfBtn.addEventListener('click', () => {
        if (Object.keys(allLogs).length === 0) {
            alert('目前沒有任何紀錄可供匯出。');
            return;
        }

        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        // 由於 jsPDF 預設不支援中文字型，我們需要透過 html2canvas 或使用內建的基本英文字型與拼音，
        // 或是載入支援中文的字體 (這通常需要一個較大的字型檔 Base64)。
        // 為了確保您能「打開並閱讀」，我們使用最直接、不需要外掛字形的瀏覽器原生列印轉 PDF 功能：
        // 建立一個隱藏的 HTML 表格內容，然後呼叫瀏覽器的印表機視窗來存成 PDF。

        // Retrieve customized name for the PDF Report title
        const profile = JSON.parse(localStorage.getItem(`userProfile_${currentUser}`));
        const defaultNames = {
            'user1': '成員 1', 'user2': '成員 2', 'user3': '成員 3',
            'user4': '成員 4', 'user5': '成員 5'
        };
        const displayName = (profile && profile['custom-name']) ? profile['custom-name'] : defaultNames[currentUser];

        let printContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>飲食紀錄匯出</title>
                <meta charset="utf-8">
                <style>
                    body { font-family: "Microsoft JhengHei", "PingFang TC", sans-serif; padding: 20px; color: #333; }
                    h1 { text-align: center; color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 10px; }
                    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                    th, td { border: 1px solid #bdc3c7; padding: 12px; text-align: left; }
                    th { background-color: #ecf0f1; font-weight: bold; }
                    tr:nth-child(even) { background-color: #f9f9f9; }
                    .summary-row { background-color: #fff3cd !important; font-weight: bold; text-align: right; border-bottom: 2px solid #ccc; }
                    .danger-text { color: #c0392b; }
                    .success-text { color: #27ae60; }
                    .footer { margin-top: 30px; text-align: center; font-size: 0.9em; color: #7f8c8d; }
                </style>
            </head>
            <body>
                <h1>每日飲食熱量紀錄 (${displayName})</h1>
                <table>
                    <thead>
                        <tr>
                            <th>日期</th>
                            <th>時間</th>
                            <th>食物名稱</th>
                            <th>熱量(大卡)</th>
                            <th>份量(單位)</th>
                        </tr>
                    </thead>
                    <tbody>
        `;

        // Sort dates descending
        const sortedDates = Object.keys(allLogs).sort((a, b) => new Date(b) - new Date(a));

        sortedDates.forEach(dateStr => {
            const dayLogs = allLogs[dateStr];
            if (!dayLogs || dayLogs.length === 0) return;
            
            // Sort times descending
            const sortedLogs = [...dayLogs].sort((a, b) => b.timestamp - a.timestamp);
            let dailyTotal = 0;
            
            sortedLogs.forEach(item => {
                dailyTotal += item.calories;
                const timeObj = new Date(item.timestamp);
                const timeStr = `${String(timeObj.getHours()).padStart(2, '0')}:${String(timeObj.getMinutes()).padStart(2, '0')}`;
                const nameStr = item.name.replace(/</g, "&lt;").replace(/>/g, "&gt;");
                const detailsStr = item.details ? item.details.replace(/</g, "&lt;").replace(/>/g, "&gt;") : "";
                
                printContent += `
                    <tr>
                        <td>${dateStr}</td>
                        <td>${timeStr}</td>
                        <td>${nameStr}</td>
                        <td>${item.calories}</td>
                        <td>${detailsStr}</td>
                    </tr>
                `;
            });

            // 計算當日的差異 (超過或剩餘)
            const diff = dailyTotal - dailyGoal;
            let statusHtml = '';
            if (diff > 0) {
                statusHtml = `<span class="danger-text">⚠️ 超標 ${diff} 大卡</span>`;
            } else if (diff < 0) {
                statusHtml = `<span class="success-text">✅ 剩餘 ${Math.abs(diff)} 大卡</span>`;
            } else {
                statusHtml = `<span class="success-text">✅ 剛好達標</span>`;
            }

            // 加入當日總結列
            printContent += `
                    <tr class="summary-row">
                        <td colspan="3">📊 ${dateStr} 結算與目標分析：</td>
                        <td colspan="2">總攝取：${dailyTotal} 大卡 | 基礎代謝目標：${dailyGoal} 大卡 | ${statusHtml}</td>
                    </tr>
            `;
        });

        printContent += `
                    </tbody>
                </table>
                <div class="footer">匯出時間: ${new Date().toLocaleString('zh-TW')}</div>
            </body>
            </html>
        `;

        // 開啟一個新的列印視窗
        const printWindow = window.open('', '_blank', 'width=800,height=600');
        printWindow.document.write(printContent);
        printWindow.document.close();
        
        // 確保資源載入後呼叫印表機，讓使用者可以選擇 "另存為 PDF"
        printWindow.focus();
        setTimeout(() => {
            printWindow.print();
            // 列印完成後可選擇自動關閉視窗 (部分瀏覽器支援)
            // printWindow.close(); 
        }, 500);
    });

    // --- AI Image Recognition Logic (Simulated) ---
    let tempScannedItems = []; // Hold items until confirmed

    scanPhotoBtn.addEventListener('click', () => {
        photoUploadInput.click();
    });

    photoUploadInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(event) {
                // Reset modal state
                scanImagePreview.src = event.target.result;
                scannerOverlay.style.display = 'flex';
                document.getElementById('scanner-laser').style.display = 'block';
                scanResultsContainer.classList.add('hidden');
                tempScannedItems = [];
                scanDetectedItems.innerHTML = '';
                scanTotalCalories.textContent = '0';
                
                // Show modal
                aiScanModal.classList.remove('hidden');

                // Simulate AI Processing Delay (2.5 seconds)
                setTimeout(() => {
                    simulateAIAnalysis();
                }, 2500);
            };
            reader.readAsDataURL(file);
        }
        // Reset input so the same file can be selected again if needed
        e.target.value = '';
    });

    function simulateAIAnalysis() {
        // Hide scanning animations
        scannerOverlay.style.display = 'none';
        document.getElementById('scanner-laser').style.display = 'none';
        
        // 1. Extra image color to perform a "Smarter" recognition heuristic
        const imgEl = document.getElementById('scan-image-preview');
        const colorData = getAverageColor(imgEl);
        const categoryLabel = determineFoodCategoryByColor(colorData.r, colorData.g, colorData.b);
        
        console.log(`AI Image Analysis -> R:${colorData.r} G:${colorData.g} b:${colorData.b} | Category: ${categoryLabel}`);
        const possibleFoods = getPossibleFoods(categoryLabel);
        
        const numItems = Math.floor(Math.random() * 2) + 1; // 1 to 2 items to prevent overload
        let totalCal = 0;
        
        for (let i = 0; i < numItems; i++) {
            const randomFood = possibleFoods[Math.floor(Math.random() * possibleFoods.length)];
            const randomServing = parseFloat((Math.random() * (1.5 - 0.5) + 0.5).toFixed(1)); // 0.5 to 1.5 servings
            
            const itemCalories = Math.round(randomFood.calories * randomServing);
            totalCal += itemCalories;
            
            tempScannedItems.push({
                name: randomFood.name,
                serving: randomServing,
                unit: randomFood.unit,
                calories: itemCalories
            });
            
            // Build UI for detected item
            const div = document.createElement('div');
            div.className = 'detected-item-row';
            div.innerHTML = `
                <div>
                    <span class="detected-name">${randomFood.name} <small style="color:var(--text-muted)">(${categoryLabel}特徵)</small></span>
                    <br>
                    <small>辨識份量: ${randomServing} ${randomFood.unit}</small>
                </div>
                <div class="detected-cal">${itemCalories} 大卡</div>
            `;
            scanDetectedItems.appendChild(div);
        }
        
        scanTotalCalories.textContent = totalCal;
        // Reveal results
        scanResultsContainer.classList.remove('hidden');
    }

    // --- AI Smarter Heuristic Functions ---
    function getAverageColor(imageElement) {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        const width = canvas.width = 100;
        const height = canvas.height = 100;
        
        try {
            context.drawImage(imageElement, 0, 0, width, height);
            const imgData = context.getImageData(0, 0, width, height);
            
            let r = 0, g = 0, b = 0, count = 0;
            for (let i = 0; i < imgData.data.length; i += 4) {
                // Ignore transparent or extreme white/black background pixels for better accuracy
                if (imgData.data[i+3] > 0 && !(imgData.data[i] > 240 && imgData.data[i+1] > 240 && imgData.data[i+2] > 240) && !(imgData.data[i] < 20 && imgData.data[i+1] < 20 && imgData.data[i+2] < 20)) {
                    r += imgData.data[i];
                    g += imgData.data[i+1];
                    b += imgData.data[i+2];
                    count++;
                }
            }
            if(count === 0) return { r: 200, g: 200, b: 200 }; // fallback
            return { r: Math.floor(r/count), g: Math.floor(g/count), b: Math.floor(b/count) };
        } catch (e) {
            console.error("Canvas image data extraction failed", e);
            return { r: 200, g: 200, b: 200 };
        }
    }

    function determineFoodCategoryByColor(r, g, b) {
        if (g > Math.max(r, b) + 15) return "蔬菜"; // 偏綠
        if (r > 130 && g > 90 && b < 90) return "炸物或麵包"; // 偏橘黃
        if (r > Math.max(g, b) + 25) return "肉類或紅果"; // 偏紅
        if (r > 190 && g > 190 && b > 180) return "白飯與蛋奶"; // 偏白
        if (r < 90 && g < 90 && b < 90) return "深色飲品"; // 偏黑
        return "混合主食";
    }

    function getPossibleFoods(categoryLabel) {
        let possible = [];
        const db = foodDatabase;
        
        switch(categoryLabel) {
            case "蔬菜":
                possible = db["蔬菜類 (Vegetables)"];
                break;
            case "炸物或麵包":
                possible = db["零食小吃與飲料 (Snacks & Drinks)"].filter(f => !f.name.includes("茶") && !f.name.includes("咖啡") && f.calories > 100);
                possible = possible.concat(db["主食類 (Staples)"].filter(f => f.name.includes("吐司") || f.name.includes("堡") || f.name.includes("餅")));
                break;
            case "肉類或紅果":
                possible = db["肉類與蛋白質 (Proteins)"].filter(f => !f.name.includes("豆腐") && !f.name.includes("漿"));
                possible = possible.concat(db["水果類 (Fruits)"].filter(f => f.name.includes("蘋果") || f.name.includes("番茄") || f.name.includes("火龍果")));
                break;
            case "白飯與蛋奶":
                possible = db["主食類 (Staples)"].filter(f => f.name.includes("飯") || f.name.includes("粥") || f.name.includes("麵") || f.name.includes("餃"));
                possible = possible.concat(db["肉類與蛋白質 (Proteins)"].filter(f => f.name.includes("蛋") || f.name.includes("奶") || f.name.includes("豆腐")));
                break;
            case "深色飲品":
                possible = db["零食小吃與飲料 (Snacks & Drinks)"].filter(f => f.name.includes("茶") || f.name.includes("咖啡") || f.name.includes("肉"));
                possible = possible.concat(db["主食類 (Staples)"].filter(f => f.name.includes("紫米") || f.name.includes("糙米")));
                break;
            default:
                possible = db["主食類 (Staples)"].concat(db["根莖類 (Root Vegetables)"]).concat(db["肉類與蛋白質 (Proteins)"]);
        }
        return possible.length > 0 ? possible : db["主食類 (Staples)"];
    }

    closeScanModalBtn.addEventListener('click', () => {
        aiScanModal.classList.add('hidden');
    });
    
    addScannedItemsBtn.addEventListener('click', () => {
        const currentKey = getDateString(currentDate);
        if(!allLogs[currentKey]) allLogs[currentKey] = [];
        
        tempScannedItems.forEach(item => {
            allLogs[currentKey].push({
                id: Date.now().toString() + Math.random().toString(36).substr(2, 5), // unique ID
                name: item.name,
                serving: item.serving,
                unit: item.unit,
                calories: item.calories,
                timestamp: new Date().getTime(),
                details: `${item.serving} ${item.unit} (AI 辨識)`
            });
        });
        
        saveLogs();
        renderLog();
        
        aiScanModal.classList.add('hidden');
        alert(`成功將 ${tempScannedItems.length} 項 AI 掃描結果加入今日紀錄！`);
    });

    function saveLogs() { // Renamed saveData to saveLogs
        localStorage.setItem(`calorieLogs_${currentUser}`, JSON.stringify(allLogs)); // Suffixed key
        initOrUpdateChart(); // Update chart on data change
    }

    function renderLog() {
        const currentKey = getDateString(currentDate); // Changed getLocalDateString to getDateString
        const dailyLogs = allLogs[currentKey] || [];
        
        foodListEl.innerHTML = '';
        let totalCals = 0;

        if (dailyLogs.length === 0) {
            emptyStateEl.style.display = 'block';
            foodListEl.style.display = 'none';
        } else {
            emptyStateEl.style.display = 'none';
            foodListEl.style.display = 'block';

            const sortedLog = [...dailyLogs].sort((a, b) => b.timestamp - a.timestamp);

            sortedLog.forEach(item => {
                totalCals += item.calories;
                const li = document.createElement('li');
                li.className = 'food-item';
                li.innerHTML = `
                    <div class="food-item-info">
                        <div class="food-item-name">${item.name}</div>
                        <div class="food-item-details">${item.serving} ${item.unit}</div>
                    </div>
                    <div class="food-item-calories">${item.calories} <small>大卡</small></div>
                    <button class="btn-remove" onclick="removeItem('${item.id}')" title="移除">
                        <ion-icon name="trash-outline"></ion-icon>
                    </button>
                `;
                foodListEl.appendChild(li);
            });
        }

        animateValue(totalCaloriesEl, parseInt(totalCaloriesEl.textContent) || 0, totalCals, 500);
        updateProgress(totalCals, dailyLogs);
    }

    function updateProgress(currentCals, dailyLogs) {
        let percent = (currentCals / dailyGoal) * 100;
        
        // Handle Warning state
        if (currentCals > dailyGoal) {
            circlePath.style.stroke = 'var(--danger-color)';
            percent = 100; 
            warningContainer.classList.remove('hidden'); // Show cute nurse warning!
            
            // Collect current conditions
            const conditions = {
                diabetes: document.getElementById('cond-diabetes').checked,
                hypertension: document.getElementById('cond-hypertension').checked,
                cholesterol: document.getElementById('cond-cholesterol').checked,
                kidney: document.getElementById('cond-kidney').checked
            };
            
            // Show dynamic dietary advice
            adviceText.innerHTML = generateDietaryAdvice(dailyLogs, currentCals, dailyGoal, conditions);
            advicePanel.classList.remove('hidden');
        } else {
            warningContainer.classList.add('hidden'); // Hide warning
            advicePanel.classList.add('hidden'); // Hide advice
            
            if (percent > 85) {
                circlePath.style.stroke = '#f59e0b'; // warning (amber)
            } else {
                circlePath.style.stroke = 'var(--success-color)';
            }
        }

        circlePath.style.strokeDasharray = `${percent}, 100`;
    }

    function generateDietaryAdvice(logs, totalCals, goal, conditions) {
        let advice = `您今日已超標 <strong>${totalCals - goal}</strong> 大卡！<br><br>`;
        
        let categoryCounts = { "Staples": 0, "Snacks": 0, "Proteins": 0, "Veggies": 0 };
        let highestCalorieFood = null;
        let maxCals = 0;
        let hasDeepFriedOrHighFat = false;
        let hasHighSugar = false;

        logs.forEach(item => {
            // Find highest calorie item
            if (item.calories > maxCals) {
                maxCals = item.calories;
                highestCalorieFood = item.name;
            }
            
            // Simple keyword matching for fat/sugar
            if (item.name.includes("炸") || item.name.includes("滷肉") || item.name.includes("洋芋片") || item.name.includes("臭豆腐")) {
                hasDeepFriedOrHighFat = true;
            }
            if (item.name.includes("珍奶") || item.name.includes("奶茶") || item.name.includes("布丁") || item.name.includes("甜")) {
                hasHighSugar = true;
            }
            
            // Reverse lookup category from foodDatabase
            for (const cat in foodDatabase) {
                if (foodDatabase[cat].some(f => f.name === item.name)) {
                    if (cat.includes("主食") || cat.includes("根莖")) categoryCounts["Staples"] += item.calories;
                    if (cat.includes("零食小吃")) categoryCounts["Snacks"] += item.calories;
                    if (cat.includes("肉類")) categoryCounts["Proteins"] += item.calories;
                    if (cat.includes("蔬菜") || cat.includes("水果")) categoryCounts["Veggies"] += item.calories;
                }
            }
        });

        if (highestCalorieFood) {
            advice += `🧨 <strong>熱量元凶：</strong> 今日最高熱量的是「<strong>${highestCalorieFood}</strong>」(${maxCals}大卡)。<br><br>`;
        }
        
        // --- 針對慢性病的緊急提醒 ---
        let conditionWarnings = [];
        if (conditions.diabetes && (categoryCounts["Snacks"] > 0 || categoryCounts["Staples"] > goal * 0.4 || hasHighSugar)) {
            conditionWarnings.push(`⚠️ <strong>【糖尿病警示】</strong> 您的精緻澱粉與糖分攝取可能有危險！請務必改喝無糖飲品，並將精緻白飯替換為糙米或全穀物，以免血糖劇烈波動。`);
        }
        if (conditions.hypertension && (highestCalorieFood && (highestCalorieFood.includes("麵線") || highestCalorieFood.includes("牛肉麵") || highestCalorieFood.includes("滷肉飯") || categoryCounts["Snacks"] > 0))) {
            conditionWarnings.push(`⚠️ <strong>【高血壓警示】</strong> 小吃類與湯麵通常含有超高「鈉」含量！這會讓血壓飆高。建議您明天飲食以清淡、減少沾醬為主，湯麵的湯千萬不要喝完。`);
        }
        if (conditions.cholesterol && hasDeepFriedOrHighFat) {
            conditionWarnings.push(`⚠️ <strong>【高血脂警示】</strong> 攝取了過多油炸、高油脂食物！飽和脂肪會導致血管阻塞風險上升。建議您明天多吃蔬菜與燕麥來幫助代謝膽固醇。`);
        }
        if (conditions.kidney && categoryCounts["Proteins"] > goal * 0.3) {
            conditionWarnings.push(`⚠️ <strong>【腎臟病警示】</strong> 您今天的蛋白質攝取量偏高！過多蛋白質與肉類會加重腎臟過濾負擔。請注意依照醫師指示控制蛋白質攝取份量。`);
        }
        
        if (conditionWarnings.length > 0) {
            advice += `<div style="background: rgba(220, 38, 38, 0.15); padding: 0.75rem; border-left: 3px solid #ef4444; border-radius: 0.25rem; margin-bottom: 1rem;">`;
            advice += conditionWarnings.join("<br><br>");
            advice += `</div>`;
        }

        // --- 一般性改善建議 ---
        if (categoryCounts["Snacks"] > goal * 0.3) {
            advice += `💡 <strong>一般建議：</strong> 您攝取了大量的「零食與含糖飲料」！這類多為空熱量。建議您明天先從<strong>戒除含糖飲料</strong>開始。`;
        } else if (categoryCounts["Staples"] > goal * 0.5 && !conditions.diabetes) {
            advice += `💡 <strong>一般建議：</strong> 您的「碳水化合物」比例偏高！建議明天的午晚餐可以<strong>將白飯減半</strong>，多吃點蔬菜增加飽足感。`;
        } else if (categoryCounts["Proteins"] > goal * 0.4 && !conditions.kidney) {
            advice += `💡 <strong>一般建議：</strong> 攝取過多肉類也會同時吃下隱藏脂肪！建議可以先嘗試用<strong>植物性蛋白（如豆漿、豆腐）</strong>替換掉一餐的肉類。`;
        } else if (categoryCounts["Veggies"] < goal * 0.1) {
             advice += `💡 <strong>一般建議：</strong> 您的「蔬果攝取量嚴重不足」！缺乏膳食纖維會影響腸胃道且容易產生飢餓感。明天吃飯一定要點一份燙青菜！`;
        } else if (conditionWarnings.length === 0) {
            advice += `💡 <strong>一般建議：</strong> 總熱量稍微偏高了！建議您今天可以多喝水幫助代謝，或者<strong>快走 30 分鐘</strong>來消耗一點多餘的熱量，明天繼續努力喔！`;
        }

        return advice;
    }

    function animateValue(obj, start, end, duration) {
        let startTimestamp = null;
        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            obj.innerHTML = Math.floor(progress * (end - start) + start);
            if (progress < 1) {
                window.requestAnimationFrame(step);
            }
        };
        window.requestAnimationFrame(step);
    }

    // --- Initialization ---
    initDropdowns();
    updateDateDisplay(); // This triggers initial renderLog
    initOrUpdateChart();
});
