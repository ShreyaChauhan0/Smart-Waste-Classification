const CATEGORY_COLORS = {
    plastic: '#3b82f6',
    paper: '#eab308',
    glass: '#22c55e',
    metal: '#a855f7',
    trash: '#ef4444',
    cardboard: '#f97316',
};

const CATEGORY_LABELS = {
    plastic: 'Plastic',
    paper: 'Paper',
    glass: 'Glass',
    metal: 'Metal',
    trash: 'Trash',
    cardboard: 'Cardboard',
};

let stats = {
    total: 0,
    plastic: 0,
    paper: 0,
    glass: 0,
    metal: 0,
    trash: 0,
    cardboard: 0,
};

let distributionChart = null;

function loadStats() {
    const saved = localStorage.getItem('visionsort_stats');
    if (saved) stats = JSON.parse(saved);
    updateStatCards();
}

function saveStats() {
    localStorage.setItem('visionsort_stats', JSON.stringify(stats));
}

function formatNumber(n) {
    return n.toLocaleString();
}

function updateStatCards() {
    document.getElementById('statTotal').textContent = formatNumber(stats.total);
    document.getElementById('statPlastic').textContent = formatNumber(stats.plastic);
    document.getElementById('statPaper').textContent = formatNumber(stats.paper + stats.cardboard);
    document.getElementById('statGlass').textContent = formatNumber(stats.glass);
    document.getElementById('statMetal').textContent = formatNumber(stats.metal);
    document.getElementById('statTrash').textContent = formatNumber(stats.trash);

    const total = stats.total || 1;
    const pctEls = document.querySelectorAll('.stat-pct');
    if (pctEls.length >= 5) {
        pctEls[0].textContent = ((stats.plastic / total) * 100).toFixed(1) + '%';
        pctEls[1].textContent = (((stats.paper + stats.cardboard) / total) * 100).toFixed(1) + '%';
        pctEls[2].textContent = ((stats.glass / total) * 100).toFixed(1) + '%';
        pctEls[3].textContent = ((stats.metal / total) * 100).toFixed(1) + '%';
        pctEls[4].textContent = ((stats.trash / total) * 100).toFixed(1) + '%';
    }

    document.getElementById('legendPlastic').textContent = formatNumber(stats.plastic);
    document.getElementById('legendPaper').textContent = formatNumber(stats.paper + stats.cardboard);
    document.getElementById('legendGlass').textContent = formatNumber(stats.glass);
    document.getElementById('legendMetal').textContent = formatNumber(stats.metal);
    document.getElementById('legendTrash').textContent = formatNumber(stats.trash);

    updateChart();
}

function initChart() {
    const ctx = document.getElementById('distributionChart').getContext('2d');
    distributionChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Plastic', 'Paper', 'Glass', 'Metal', 'Trash'],
            datasets: [{
                data: [
                    stats.plastic,
                    stats.paper + stats.cardboard,
                    stats.glass,
                    stats.metal,
                    stats.trash,
                ],
                backgroundColor: [
                    CATEGORY_COLORS.plastic,
                    CATEGORY_COLORS.paper,
                    CATEGORY_COLORS.glass,
                    CATEGORY_COLORS.metal,
                    CATEGORY_COLORS.trash,
                ],
                borderWidth: 0,
                hoverOffset: 6,
            }],
        },
        options: {
            cutout: '65%',
            plugins: {
                legend: { display: false },
            },
            maintainAspectRatio: true,
        },
    });
}

function updateChart() {
    if (!distributionChart) return;
    distributionChart.data.datasets[0].data = [
        stats.plastic,
        stats.paper + stats.cardboard,
        stats.glass,
        stats.metal,
        stats.trash,
    ];
    distributionChart.update();
}

function incrementStats(category) {
    stats.total += 1;
    if (stats[category] !== undefined) {
        stats[category] += 1;
    } else {
        stats.trash += 1;
    }
    saveStats();
    updateStatCards();
}

function showPrediction(data) {
    const category = data.prediction.toLowerCase();
    const rec = data.recommendation;

    document.getElementById('predictionEmpty').classList.add('hidden');
    document.getElementById('predictionResult').classList.remove('hidden');
    document.getElementById('suggestionEmpty').classList.add('hidden');
    document.getElementById('suggestionContent').classList.remove('hidden');

    document.getElementById('resultImage').src = data.image_url;
    document.getElementById('resultCategory').textContent = CATEGORY_LABELS[category] || category;
    document.getElementById('resultConfidence').textContent = data.confidence + '%';
    document.getElementById('confidenceBar').style.width = data.confidence + '%';

    const recyclableBtn = document.getElementById('recyclableBtn');
    if (rec.recyclable) {
        recyclableBtn.innerHTML = '<i class="fa-solid fa-recycle"></i> Recyclable';
        recyclableBtn.classList.remove('not-recyclable');
    } else {
        recyclableBtn.innerHTML = '<i class="fa-solid fa-trash-can"></i> Not Recyclable';
        recyclableBtn.classList.add('not-recyclable');
    }

    document.getElementById('resultIcon').style.color = rec.color || CATEGORY_COLORS[category];

    document.getElementById('suggestionTitle').textContent = rec.dispose;
    document.getElementById('suggestionWhy').textContent = rec.why;
    document.getElementById('suggestionImpact').textContent = rec.impact;

    const bin = document.getElementById('binIllustration');
    bin.style.borderColor = rec.color || CATEGORY_COLORS[category];
    bin.style.background = (rec.color || CATEGORY_COLORS[category]) + '26';
    bin.style.color = rec.color || CATEGORY_COLORS[category];
}

function addRecentItem(data) {
    const list = document.getElementById('recentList');
    list.querySelectorAll('.demo').forEach(el => el.remove());

    const category = data.prediction.toLowerCase();
    const li = document.createElement('li');
    li.className = 'recent-item';
    li.innerHTML = `
        <img src="${data.image_url}" alt="${data.filename}" class="recent-thumb">
        <div class="recent-info">
            <p class="recent-name">${data.filename}</p>
            <span class="recent-badge ${category}">${CATEGORY_LABELS[category] || category}</span>
        </div>
        <span class="recent-confidence ${category}">${data.confidence}%</span>
        <span class="recent-time">Just now</span>
    `;
    list.insertBefore(li, list.firstChild);

    while (list.children.length > 5) {
        list.removeChild(list.lastChild);
    }
}

async function classifyFile(file) {
    if (file.size > 5 * 1024 * 1024) {
        alert('File size exceeds 5MB limit.');
        return;
    }

    const allowed = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!allowed.includes(file.type)) {
        alert('Please upload a JPG or PNG image.');
        return;
    }

    document.getElementById('uploadInner').classList.add('hidden');
    document.getElementById('uploadLoading').classList.remove('hidden');

    const formData = new FormData();
    formData.append('image', file);

    try {
        const response = await fetch('/api/predict', {
            method: 'POST',
            body: formData,
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Prediction failed');
        }

        showPrediction(data);
        incrementStats(data.prediction.toLowerCase());
        addRecentItem(data);
    } catch (err) {
        alert('Error: ' + err.message);
    } finally {
        document.getElementById('uploadInner').classList.remove('hidden');
        document.getElementById('uploadLoading').classList.add('hidden');
    }
}

const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const chooseFileBtn = document.getElementById('chooseFileBtn');

chooseFileBtn.addEventListener('click', () => fileInput.click());

fileInput.addEventListener('change', (e) => {
    if (e.target.files[0]) classifyFile(e.target.files[0]);
    fileInput.value = '';
});

uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('dragover');
});

uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('dragover');
});

uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    if (e.dataTransfer.files[0]) classifyFile(e.dataTransfer.files[0]);
});

const sidebar = document.getElementById('sidebar');
const sidebarOverlay = document.getElementById('sidebarOverlay');

document.getElementById('mobileMenuBtn').addEventListener('click', () => {
    sidebar.classList.add('open');
    sidebarOverlay.classList.add('active');
});

document.getElementById('sidebarToggle').addEventListener('click', () => {
    sidebar.classList.toggle('open');
    sidebarOverlay.classList.toggle('active');
});

sidebarOverlay.addEventListener('click', () => {
    sidebar.classList.remove('open');
    sidebarOverlay.classList.remove('active');
});

document.getElementById('themeBtn').addEventListener('click', () => {
    document.body.classList.toggle('light-theme');
});

loadStats();
initChart();
