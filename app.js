class LeetCodeTracker {
    constructor() {
        this.goal = 100;
        this.loadData();
        this.updateDisplay();
        this.initTimer();
        this.initDailyProblem();
    }

    loadData() {
        const savedData = localStorage.getItem('leetcodeHours');
        if (savedData) {
            try {
                const data = JSON.parse(savedData);
                this.totalHours = data.totalHours || 0;
                this.sessions = data.sessions || [];
                this.goal = data.goal || 100;
                this.goalCompletedShown = data.goalCompletedShown || false;
                this.checkinDates = data.checkinDates || [];
                this.solvedProblems = data.solvedProblems || {};
                
                // Migrate old data to new format and clean up duplicates
                this.migrateAndCleanData();
                
                // Restore timer state
                if (data.timerState) {
                    this.startTime = data.timerState.startTime;
                    this.elapsedTime = data.timerState.elapsedTime || 0;
                    this.isRunning = data.timerState.isRunning || false;
                    this.isPaused = data.timerState.isPaused || false;
                    
                    // If timer was running, restore it
                    if (this.isRunning && !this.isPaused && this.startTime) {
                        const now = Date.now();
                        const timeSinceStart = Math.floor((now - this.startTime) / 1000);
                        this.elapsedTime = timeSinceStart;
                        this.resumeTimerAfterReload();
                    }
                }
            } catch (error) {
                console.error('Error loading saved data:', error);
                this.resetToDefaults();
            }
        } else {
            this.resetToDefaults();
        }
    }

    migrateAndCleanData() {
        // Remove duplicate check-in dates
        this.checkinDates = [...new Set(this.checkinDates)];
        
        // Remove any future check-in dates (invalid data)
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayStr = this.getLocalDateString(today);
        
        const beforeClean = this.checkinDates.length;
        this.checkinDates = this.checkinDates.filter(date => {
            return this.isValidCheckinDate(date);
        });
        const afterClean = this.checkinDates.length;
        
        if (beforeClean !== afterClean) {
            console.log(`Removed ${beforeClean - afterClean} invalid future check-ins`);
        }
        
        // Sort and keep only last 365 days
        this.checkinDates.sort();
        const oneYearAgo = new Date();
        oneYearAgo.setDate(oneYearAgo.getDate() - 365);
        const oneYearAgoStr = this.getLocalDateString(oneYearAgo);
        
        this.checkinDates = this.checkinDates.filter(date => date >= oneYearAgoStr);
        
        // Clean old sessions (keep only last 100)
        if (this.sessions.length > 100) {
            this.sessions = this.sessions.slice(0, 100);
        }
        
        console.log(`Data cleaned: ${this.checkinDates.length} check-ins, ${this.sessions.length} sessions`);
    }

    resetToDefaults() {
        this.totalHours = 0;
        this.sessions = [];
        this.goal = 100;
        this.goalCompletedShown = false;
        this.checkinDates = [];
        this.solvedProblems = {};
        this.initTimer();
    }

    saveData() {
        const data = {
            totalHours: this.totalHours,
            sessions: this.sessions,
            goal: this.goal,
            goalCompletedShown: this.goalCompletedShown,
            checkinDates: this.checkinDates,
            solvedProblems: this.solvedProblems,
            timerState: {
                startTime: this.startTime,
                elapsedTime: this.elapsedTime,
                isRunning: this.isRunning,
                isPaused: this.isPaused
            }
        };
        localStorage.setItem('leetcodeHours', JSON.stringify(data));
    }

    addHours(hours) {
        if (hours <= 0) return;
        
        this.totalHours += hours;
        
        const session = {
            hours: hours,
            date: new Date().toLocaleString(),
            timestamp: Date.now()
        };
        
        this.sessions.unshift(session);
        
        if (this.sessions.length > 10) {
            this.sessions = this.sessions.slice(0, 10);
        }
        
        // Auto check-in when adding hours
        this.autoCheckin();
        
        this.saveData();
        this.updateDisplay();
    }

    getLocalDateString(date = new Date()) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    isValidCheckinDate(dateStr) {
        const targetDate = new Date(dateStr + 'T00:00:00');
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        // Only allow check-ins for today or past dates
        return targetDate <= today;
    }

    autoCheckin() {
        const today = this.getLocalDateString();
        
        // Validate date before checking in
        if (!this.isValidCheckinDate(today)) {
            return;
        }
        
        // Check if already checked in today
        if (!this.checkinDates.includes(today)) {
            this.checkinDates.push(today);
            
            // Keep only last 365 days of check-ins
            if (this.checkinDates.length > 365) {
                this.checkinDates.sort();
                this.checkinDates = this.checkinDates.slice(-365);
            }
        }
    }

    manualCheckin() {
        const today = this.getLocalDateString();
        
        // Validate date before checking in
        if (!this.isValidCheckinDate(today)) {
            alert(`❌ Cannot check in for future dates!`);
            return;
        }
        
        if (!this.checkinDates.includes(today)) {
            this.checkinDates.push(today);
            this.saveData();
            this.updateDisplay();
            alert(`✅ Checked in for ${new Date().toLocaleDateString()}!`);
        } else {
            alert(`✅ Already checked in today!`);
        }
    }

    getCurrentStreak() {
        if (this.checkinDates.length === 0) return 0;
        
        const sortedDates = [...this.checkinDates].sort().reverse();
        const today = this.getLocalDateString();
        let streak = 0;
        
        // Check if checked in today
        if (sortedDates[0] === today) {
            streak = 1;
            
            // Count consecutive days backwards
            for (let i = 1; i < sortedDates.length; i++) {
                const currentDate = new Date(sortedDates[i]);
                const previousDate = new Date(sortedDates[i-1]);
                const dayDiff = (previousDate - currentDate) / (24 * 60 * 60 * 1000);
                
                if (dayDiff === 1) {
                    streak++;
                } else {
                    break;
                }
            }
        }
        
        return streak;
    }

    updateDisplay() {
        document.getElementById('totalHours').textContent = this.totalHours.toFixed(1);
        
        const remaining = Math.max(0, this.goal - this.totalHours);
        document.getElementById('remainingHours').textContent = remaining.toFixed(1);
        
        const progressPercent = Math.min(100, (this.totalHours / this.goal) * 100);
        const progressFill = document.getElementById('progressFill');
        const progressText = document.getElementById('progressText');
        
        progressFill.style.width = progressPercent + '%';
        
        if (progressPercent >= 100) {
            progressText.textContent = '🎉 Goal Achieved!';
            this.checkGoalCompletion();
        } else {
            progressText.textContent = progressPercent.toFixed(1) + '%';
        }
        
        this.updateSessionsList();
        this.updateHeatmap();
        this.updateStreakDisplay();
        this.updateQuickStats();
        this.updateCheckinButton();
        this.updateWeeklyChart();
    }

    updateStreakDisplay() {
        const streak = this.getCurrentStreak();
        const checkedInToday = this.checkinDates.includes(this.getLocalDateString());
        
        // Update the title to show streak info
        const title = document.querySelector('h1');
        if (title) {
            if (streak > 0) {
                title.innerHTML = `🧠 LeetCode Hours Tracker <span style="font-size: 0.6em; color: #28a745;">🔥 ${streak} day streak</span>`;
            } else {
                title.innerHTML = '🧠 LeetCode Hours Tracker';
            }
        }
    }

    checkGoalCompletion() {
        if (this.totalHours >= this.goal && !this.goalCompletedShown) {
            this.goalCompletedShown = true;
            setTimeout(() => {
                if (confirm('🎉 Congratulations! You\'ve reached your 100-hour goal! 🎉\n\nWould you like to set a new goal?')) {
                    this.setNewGoal();
                }
            }, 500);
        }
    }

    setNewGoal() {
        const newGoal = prompt('Enter your new goal (hours):', '200');
        if (newGoal && !isNaN(newGoal) && parseFloat(newGoal) > this.totalHours) {
            this.goal = parseFloat(newGoal);
            this.goalCompletedShown = false;
            this.saveData();
            this.updateDisplay();
        }
    }

    exportData() {
        const data = {
            totalHours: this.totalHours,
            goal: this.goal,
            sessions: this.sessions,
            exportDate: new Date().toISOString()
        };
        
        const dataStr = JSON.stringify(data, null, 2);
        const dataBlob = new Blob([dataStr], {type: 'application/json'});
        
        const link = document.createElement('a');
        link.href = URL.createObjectURL(dataBlob);
        link.download = `leetcode-hours-backup-${new Date().toISOString().split('T')[0]}.json`;
        link.click();
    }

    importData(event) {
        const file = event.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                if (confirm('This will replace all your current data. Are you sure?')) {
                    this.totalHours = data.totalHours || 0;
                    this.goal = data.goal || 100;
                    this.sessions = data.sessions || [];
                    this.saveData();
                    this.updateDisplay();
                    alert('Data imported successfully!');
                }
            } catch (error) {
                alert('Error importing data. Please check the file format.');
            }
        };
        reader.readAsText(file);
    }

    updateSessionsList() {
        const sessionsList = document.getElementById('sessionsList');
        
        if (this.sessions.length === 0) {
            sessionsList.innerHTML = '<p style="text-align: center; color: #94a3b8; padding: 20px;">No sessions yet. Start your first study session!</p>';
            return;
        }
        
        sessionsList.innerHTML = this.sessions.map(session => `
            <div class="session">
                <span class="session-date">${session.date}</span>
                <span class="session-hours">${session.hours} hours</span>
            </div>
        `).join('');
    }

    updateQuickStats() {
        // Calculate this month's hours
        const today = new Date();
        const currentMonth = today.getMonth();
        const currentYear = today.getFullYear();
        
        const thisMonthSessions = this.sessions.filter(session => {
            const sessionDate = new Date(session.timestamp);
            return sessionDate.getMonth() === currentMonth && sessionDate.getFullYear() === currentYear;
        });
        
        const thisMonthHours = thisMonthSessions.reduce((total, session) => total + session.hours, 0);
        
        // Calculate average per day (based on days so far this month)
        const daysInMonth = today.getDate(); // Days elapsed so far
        const averagePerDay = daysInMonth > 0 ? thisMonthHours / daysInMonth : 0;
        
        // Calculate active days this month
        const activeDaysThisMonth = new Set(
            thisMonthSessions.map(session => {
                return new Date(session.timestamp).toDateString();
            })
        ).size;
        
        // Update display
        const thisMonthElement = document.getElementById('thisMonthHours');
        const averageElement = document.getElementById('averageHours');
        const activeDaysElement = document.getElementById('activeDays');
        
        if (thisMonthElement) {
            thisMonthElement.textContent = `${thisMonthHours.toFixed(1)} hours`;
        }
        
        if (averageElement) {
            averageElement.textContent = `${averagePerDay.toFixed(1)} hrs`;
        }
        
        if (activeDaysElement) {
            activeDaysElement.textContent = `${activeDaysThisMonth} days`;
        }
    }

    updateCheckinButton() {
        const checkinBtn = document.querySelector('button[onclick="manualCheckin()"]');
        if (!checkinBtn) return;
        
        const today = this.getLocalDateString();
        const isCheckedIn = this.checkinDates.includes(today);
        
        if (isCheckedIn) {
            checkinBtn.innerHTML = '✅ Checked In Today';
            checkinBtn.disabled = true;
            checkinBtn.style.opacity = '0.7';
        } else {
            checkinBtn.innerHTML = '✅ Check In Today';
            checkinBtn.disabled = false;
            checkinBtn.style.opacity = '1';
        }
    }

    updateWeeklyChart() {
        const chartBars = document.getElementById('weeklyChartBars');
        if (!chartBars) return;

        const dailyHours = this.getDailyHours();
        const today = new Date();
        const weekData = [];
        
        // Get current week (Sunday to Saturday)
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - today.getDay()); // Sunday
        
        for (let i = 0; i < 7; i++) {
            const date = new Date(startOfWeek);
            date.setDate(startOfWeek.getDate() + i);
            const dateStr = this.getLocalDateString(date);
            const hours = dailyHours[dateStr] || 0;
            const dayName = date.toLocaleDateString('en', { weekday: 'short' });
            const isToday = dateStr === this.getLocalDateString(today);
            
            weekData.push({
                date: dateStr,
                hours: hours,
                dayName: dayName,
                isToday: isToday
            });
        }
        
        // Calculate stats
        const totalHours = weekData.reduce((sum, day) => sum + day.hours, 0);
        const avgHours = totalHours / 7;
        const maxHours = Math.max(...weekData.map(d => d.hours), 0.1);
        const bestHours = Math.max(...weekData.map(d => d.hours));
        
        // Update stats
        document.getElementById('weeklyTotal').textContent = `${totalHours.toFixed(1)}h`;
        document.getElementById('weeklyAverage').textContent = `${avgHours.toFixed(1)}h`;
        document.getElementById('weeklyBest').textContent = `${bestHours.toFixed(1)}h`;
        
        // Clear previous chart
        chartBars.innerHTML = '';
        
        // Create bars
        weekData.forEach((day) => {
            const barHeight = Math.max((day.hours / maxHours) * 140, 4);
            
            const barContainer = document.createElement('div');
            barContainer.className = 'chart-bar';
            
            const barVisual = document.createElement('div');
            barVisual.className = 'bar-visual';
            barVisual.style.height = `${barHeight}px`;
            
            // Special styling for today
            if (day.isToday) {
                barVisual.style.background = 'linear-gradient(135deg, #e67e22 0%, #f39c12 100%)';
            }
            
            const value = document.createElement('div');
            value.className = 'chart-value';
            value.textContent = day.hours > 0 ? `${day.hours.toFixed(1)}h` : '0h';
            barVisual.appendChild(value);
            
            const label = document.createElement('div');
            label.className = 'chart-label';
            label.textContent = day.dayName;
            if (day.isToday) {
                label.style.color = '#e67e22';
                label.style.fontWeight = '700';
            }
            
            barContainer.appendChild(barVisual);
            barContainer.appendChild(label);
            chartBars.appendChild(barContainer);
        });
    }


    reset() {
        if (confirm('Are you sure you want to reset all progress? This cannot be undone.')) {
            this.totalHours = 0;
            this.sessions = [];
            this.saveData();
            this.updateDisplay();
        }
    }

    initTimer() {
        this.timerInterval = null;
        this.startTime = null;
        this.elapsedTime = 0;
        this.isRunning = false;
        this.isPaused = false;
        this.isProcessing = false;
    }

    formatTime(seconds) {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }

    updateTimerDisplay() {
        const display = document.getElementById('timerDisplay');
        display.textContent = this.formatTime(this.elapsedTime);
    }

    updateTimerStatus(status, className) {
        const statusElement = document.getElementById('timerStatus');
        statusElement.innerHTML = `<span class="${className}">${status}</span>`;
    }

    updateTimerButtons() {
        const startBtn = document.getElementById('startBtn');
        const pauseBtn = document.getElementById('pauseBtn');
        const stopBtn = document.getElementById('stopBtn');

        if (this.isRunning && !this.isPaused) {
            startBtn.disabled = true;
            pauseBtn.disabled = false;
            stopBtn.disabled = false;
            this.updateTimerStatus('Timer running...', 'status-running');
        } else if (this.isPaused) {
            startBtn.disabled = false;
            startBtn.innerHTML = '▶️ Resume';
            pauseBtn.disabled = true;
            stopBtn.disabled = false;
            this.updateTimerStatus('Timer paused', 'status-paused');
        } else {
            startBtn.disabled = false;
            startBtn.innerHTML = '▶️ Start';
            pauseBtn.disabled = true;
            stopBtn.disabled = true;
            this.updateTimerStatus('Ready to start', 'status-stopped');
        }
    }

    resumeTimerAfterReload() {
        this.timerInterval = setInterval(() => {
            this.elapsedTime = Math.floor((Date.now() - this.startTime) / 1000);
            this.updateTimerDisplay();
            this.checkLongSession();
            
            // Save state every 30 seconds
            if (this.elapsedTime % 30 === 0) {
                this.saveData();
            }
        }, 1000);
        
        this.updateTimerButtons();
        this.updateTimerDisplay();
    }

    checkLongSession() {
        const hours = this.elapsedTime / 3600;
        if (hours >= 8 && this.elapsedTime % 3600 === 0) {
            if (confirm(`You've been studying for ${Math.floor(hours)} hours! Consider taking a break. Continue?`)) {
                return;
            } else {
                this.pauseTimer();
            }
        }
    }

    startTimer() {
        if (this.isProcessing) return;
        this.isProcessing = true;
        
        setTimeout(() => { this.isProcessing = false; }, 1000);
        
        if (!this.isPaused) {
            this.elapsedTime = 0;
        }
        
        this.startTime = Date.now() - (this.elapsedTime * 1000);
        this.isRunning = true;
        this.isPaused = false;
        
        this.timerInterval = setInterval(() => {
            this.elapsedTime = Math.floor((Date.now() - this.startTime) / 1000);
            this.updateTimerDisplay();
            this.checkLongSession();
            
            // Save state every 30 seconds
            if (this.elapsedTime % 30 === 0) {
                this.saveData();
            }
        }, 1000);
        
        this.updateTimerButtons();
        this.saveData();
    }

    pauseTimer() {
        if (this.isProcessing) return;
        this.isProcessing = true;
        
        setTimeout(() => { this.isProcessing = false; }, 1000);
        
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
        this.isRunning = false;
        this.isPaused = true;
        this.updateTimerButtons();
        this.saveData();
    }

    stopTimer() {
        if (this.isProcessing) return;
        this.isProcessing = true;
        
        const minutes = this.elapsedTime / 60;
        
        if (minutes >= 1) {
            if (!confirm(`Stop timer and add ${this.formatTime(this.elapsedTime)} to your total hours?`)) {
                this.isProcessing = false;
                return;
            }
        }
        
        setTimeout(() => { this.isProcessing = false; }, 1000);
        
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
        
        const hours = this.elapsedTime / 3600;
        
        // Only add if session is at least 1 minute
        if (this.elapsedTime >= 60) {
            this.addHours(hours);
            alert(`Study session completed! ${hours.toFixed(2)} hours added to your total.`);
        } else if (this.elapsedTime > 0) {
            alert('Session too short (less than 1 minute). Time not added.');
        }
        
        this.elapsedTime = 0;
        this.isRunning = false;
        this.isPaused = false;
        this.startTime = null;
        this.updateTimerDisplay();
        this.updateTimerButtons();
        this.saveData();
    }

    getDailyHours() {
        const dailyHours = {};
        
        this.sessions.forEach(session => {
            const date = new Date(session.timestamp);
            const dateStr = this.getLocalDateString(date);
            
            if (!dailyHours[dateStr]) {
                dailyHours[dateStr] = 0;
            }
            dailyHours[dateStr] += session.hours;
        });
        
        return dailyHours;
    }

    getHeatmapLevel(hours, hasCheckin) {
        // If there's a check-in, show at least level 1 (attendance)
        if (hasCheckin) {
            if (hours === 0) return 1; // Just checked in, no study time
            if (hours < 1) return 2;   // Light study + check-in
            if (hours < 2) return 3;   // Good study + check-in
            return 4;                  // Heavy study + check-in
        }
        
        // No check-in, only show if there are actual study hours
        if (hours === 0) return 0;
        if (hours < 1) return 1;
        if (hours < 2) return 2;
        if (hours < 4) return 3;
        return 4;
    }

    updateHeatmap() {
        const grid = document.getElementById('heatmapGrid');
        const monthTitle = document.getElementById('heatmapMonthTitle');
        
        if (!grid || !monthTitle) return;
        
        const dailyHours = this.getDailyHours();
        const today = new Date();
        const todayStr = this.getLocalDateString(today);
        const currentMonth = today.getMonth();
        const currentYear = today.getFullYear();
        
        // Get first and last day of current month
        const firstDay = new Date(currentYear, currentMonth, 1);
        const lastDay = new Date(currentYear, currentMonth + 1, 0);
        
        // Get the Sunday before the first day (for calendar grid alignment)
        const startDate = new Date(firstDay);
        startDate.setDate(firstDay.getDate() - firstDay.getDay());
        
        // Get the Saturday after the last day (for calendar grid alignment)
        const endDate = new Date(lastDay);
        endDate.setDate(lastDay.getDate() + (6 - lastDay.getDay()));
        
        grid.innerHTML = '';
        
        const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                       'July', 'August', 'September', 'October', 'November', 'December'];
        
        monthTitle.textContent = `${months[currentMonth]} ${currentYear}`;
        
        // Calculate total days needed
        const msPerDay = 24 * 60 * 60 * 1000;
        const totalDays = Math.round((endDate - startDate) / msPerDay) + 1;
        
        // Create calendar days
        for (let i = 0; i < totalDays; i++) {
            const currentDate = new Date(startDate);
            currentDate.setDate(startDate.getDate() + i);
            
            const dateStr = this.getLocalDateString(currentDate);
            const hours = dailyHours[dateStr] || 0;
            const hasCheckin = this.checkinDates.includes(dateStr);
            const level = this.getHeatmapLevel(hours, hasCheckin);
            
            const dayElement = document.createElement('div');
            dayElement.className = `heatmap-day level-${level}`;
            
            // Show day number
            dayElement.textContent = currentDate.getDate();
            
            // Style different types of days
            if (currentDate.getMonth() !== currentMonth) {
                // Days from previous/next month
                dayElement.classList.add('other-month');
            }
            
            if (dateStr === todayStr) {
                // Today
                dayElement.classList.add('today');
            }
            
            if (currentDate > today) {
                // Future dates
                dayElement.style.opacity = '0.5';
            }
            
            // Add tooltip
            const tooltip = document.createElement('div');
            tooltip.className = 'heatmap-tooltip';
            
            let tooltipText = `${currentDate.toLocaleDateString()}`;
            if (dateStr === todayStr) {
                tooltipText += ` (Today)`;
            }
            if (hasCheckin) {
                tooltipText += ` ✅ Checked in`;
            }
            if (hours > 0) {
                tooltipText += ` • ${hours.toFixed(1)} hours studied`;
            }
            if (!hasCheckin && hours === 0 && currentDate <= today) {
                tooltipText += ` • No activity`;
            }
            
            tooltip.textContent = tooltipText;
            tooltip.style.display = 'none';
            dayElement.appendChild(tooltip);
            
            dayElement.addEventListener('mouseenter', (e) => {
                tooltip.style.display = 'block';
                tooltip.style.left = '50%';
                tooltip.style.top = '-50px';
            });
            
            dayElement.addEventListener('mouseleave', () => {
                tooltip.style.display = 'none';
            });
            
            grid.appendChild(dayElement);
        }
        
        console.log(`Monthly heatmap: ${months[currentMonth]} ${currentYear}, Today: ${todayStr}`);
    }

    initDailyProblem() {
        this.problemDatabase = [
            { id: 1, title: "Two Sum", difficulty: "Easy", description: "Find two numbers that add up to a target value.", url: "https://leetcode.com/problems/two-sum/" },
            { id: 2, title: "Add Two Numbers", difficulty: "Medium", description: "Add two numbers represented as linked lists.", url: "https://leetcode.com/problems/add-two-numbers/" },
            { id: 3, title: "Longest Substring Without Repeating Characters", difficulty: "Medium", description: "Find the longest substring without repeating characters.", url: "https://leetcode.com/problems/longest-substring-without-repeating-characters/" },
            { id: 4, title: "Median of Two Sorted Arrays", difficulty: "Hard", description: "Find the median of two sorted arrays.", url: "https://leetcode.com/problems/median-of-two-sorted-arrays/" },
            { id: 5, title: "Longest Palindromic Substring", difficulty: "Medium", description: "Find the longest palindromic substring.", url: "https://leetcode.com/problems/longest-palindromic-substring/" },
            { id: 20, title: "Valid Parentheses", difficulty: "Easy", description: "Check if parentheses are valid and properly closed.", url: "https://leetcode.com/problems/valid-parentheses/" },
            { id: 21, title: "Merge Two Sorted Lists", difficulty: "Easy", description: "Merge two sorted linked lists.", url: "https://leetcode.com/problems/merge-two-sorted-lists/" },
            { id: 26, title: "Remove Duplicates from Sorted Array", difficulty: "Easy", description: "Remove duplicates from a sorted array in-place.", url: "https://leetcode.com/problems/remove-duplicates-from-sorted-array/" },
            { id: 53, title: "Maximum Subarray", difficulty: "Medium", description: "Find the contiguous subarray with the largest sum.", url: "https://leetcode.com/problems/maximum-subarray/" },
            { id: 70, title: "Climbing Stairs", difficulty: "Easy", description: "Calculate ways to climb stairs with 1 or 2 steps.", url: "https://leetcode.com/problems/climbing-stairs/" },
            { id: 101, title: "Symmetric Tree", difficulty: "Easy", description: "Check if a binary tree is symmetric.", url: "https://leetcode.com/problems/symmetric-tree/" },
            { id: 104, title: "Maximum Depth of Binary Tree", difficulty: "Easy", description: "Find the maximum depth of a binary tree.", url: "https://leetcode.com/problems/maximum-depth-of-binary-tree/" },
            { id: 121, title: "Best Time to Buy and Sell Stock", difficulty: "Easy", description: "Find the best day to buy and sell stock for maximum profit.", url: "https://leetcode.com/problems/best-time-to-buy-and-sell-stock/" },
            { id: 125, title: "Valid Palindrome", difficulty: "Easy", description: "Check if a string is a valid palindrome.", url: "https://leetcode.com/problems/valid-palindrome/" },
            { id: 136, title: "Single Number", difficulty: "Easy", description: "Find the number that appears only once.", url: "https://leetcode.com/problems/single-number/" },
            { id: 141, title: "Linked List Cycle", difficulty: "Easy", description: "Detect if a linked list has a cycle.", url: "https://leetcode.com/problems/linked-list-cycle/" },
            { id: 206, title: "Reverse Linked List", difficulty: "Easy", description: "Reverse a singly linked list.", url: "https://leetcode.com/problems/reverse-linked-list/" },
            { id: 217, title: "Contains Duplicate", difficulty: "Easy", description: "Check if array contains any duplicates.", url: "https://leetcode.com/problems/contains-duplicate/" },
            { id: 226, title: "Invert Binary Tree", difficulty: "Easy", description: "Invert a binary tree.", url: "https://leetcode.com/problems/invert-binary-tree/" },
            { id: 242, title: "Valid Anagram", difficulty: "Easy", description: "Check if two strings are anagrams.", url: "https://leetcode.com/problems/valid-anagram/" }
        ];
        
        this.updateDailyProblem();
    }

    getDailyProblems() {
        const today = new Date();
        const dayOfYear = Math.floor((today - new Date(today.getFullYear(), 0, 0)) / 86400000);
        
        // Get two different problems for today
        const problemIndex1 = dayOfYear % this.problemDatabase.length;
        const problemIndex2 = (dayOfYear + 7) % this.problemDatabase.length; // Offset by 7 to ensure different problem
        
        return [
            this.problemDatabase[problemIndex1],
            this.problemDatabase[problemIndex2]
        ];
    }

    updateDailyProblem() {
        const problems = this.getDailyProblems();
        const today = this.getLocalDateString();
        
        // Update each problem
        problems.forEach((problem, index) => {
            const problemNum = index + 1;
            const isSolved = this.solvedProblems[today] && this.solvedProblems[today][problemNum] === problem.id;
            
            document.getElementById(`problemTitle${problemNum}`).textContent = `${problem.id}. ${problem.title}`;
            document.getElementById(`problemDescription${problemNum}`).textContent = problem.description;
            document.getElementById(`problemLink${problemNum}`).href = problem.url;
            
            const difficultyElement = document.getElementById(`problemDifficulty${problemNum}`);
            difficultyElement.textContent = problem.difficulty;
            difficultyElement.className = `problem-difficulty difficulty-${problem.difficulty.toLowerCase()}`;
            
            const statusElement = document.getElementById(`problemStatus${problemNum}`);
            const markSolvedBtn = document.getElementById(`markSolvedBtn${problemNum}`);
            
            if (isSolved) {
                statusElement.innerHTML = '<span class="status-solved">✅ Solved today!</span>';
                markSolvedBtn.disabled = true;
                markSolvedBtn.textContent = '✅ Already Solved';
            } else {
                statusElement.innerHTML = '<span class="status-pending">💭 Ready to solve</span>';
                markSolvedBtn.disabled = false;
                markSolvedBtn.textContent = '✅ Mark as Solved';
            }
        });
    }

    markProblemSolved(problemNumber) {
        const today = this.getLocalDateString();
        const problems = this.getDailyProblems();
        const problem = problems[problemNumber - 1];
        
        if (!this.solvedProblems[today]) {
            this.solvedProblems[today] = {};
        }
        
        if (!this.solvedProblems[today][problemNumber]) {
            this.solvedProblems[today][problemNumber] = problem.id;
            this.saveData();
            this.updateDailyProblem();
            
            // Auto check-in when solving a problem
            this.autoCheckin();
            this.updateDisplay();
            
            alert(`🎉 Great job! You've solved "${problem.title}"!`);
        }
    }
}

const tracker = new LeetCodeTracker();

function addHours() {
    const input = document.getElementById('hoursInput');
    const hours = parseFloat(input.value);
    
    if (isNaN(hours) || hours <= 0) {
        alert('Please enter a valid number of hours');
        return;
    }
    
    if (hours > 24) {
        alert('Please enter a reasonable number of hours (24 or less)');
        return;
    }
    
    tracker.addHours(hours);
    input.value = '1';
}

function resetProgress() {
    tracker.reset();
}

document.getElementById('hoursInput').addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        addHours();
    }
});

function startTimer() {
    tracker.startTimer();
}

function pauseTimer() {
    tracker.pauseTimer();
}

function stopTimer() {
    tracker.stopTimer();
}

function exportData() {
    tracker.exportData();
}

function importData(event) {
    tracker.importData(event);
}

function setNewGoal() {
    tracker.setNewGoal();
}

function manualCheckin() {
    tracker.manualCheckin();
}

function markProblemSolved(problemNumber) {
    tracker.markProblemSolved(problemNumber);
}

document.addEventListener('DOMContentLoaded', function() {
    tracker.updateDisplay();
    tracker.updateTimerButtons();
});

// Keyboard shortcuts
document.addEventListener('keydown', function(e) {
    if (e.target.tagName === 'INPUT') return;
    
    if (e.ctrlKey || e.metaKey) {
        switch(e.key) {
            case 's':
                e.preventDefault();
                if (!tracker.isRunning) {
                    startTimer();
                } else if (!tracker.isPaused) {
                    pauseTimer();
                } else {
                    startTimer();
                }
                break;
            case 'e':
                e.preventDefault();
                if (tracker.isRunning || tracker.isPaused) {
                    stopTimer();
                }
                break;
            case 'b':
                e.preventDefault();
                exportData();
                break;
        }
    }
});

// Add keyboard shortcuts help
window.addEventListener('load', function() {
    const container = document.querySelector('.container');
    const helpDiv = document.createElement('div');
    helpDiv.style.cssText = `
        margin-top: 20px;
        padding: 15px;
        background: #f8f9fa;
        border-radius: 8px;
        font-size: 0.9em;
        color: #666;
        text-align: center;
    `;
    helpDiv.innerHTML = `
        <strong>Keyboard shortcuts:</strong> 
        Ctrl+S (Start/Pause), Ctrl+E (Stop), Ctrl+B (Export)
    `;
    container.appendChild(helpDiv);
});