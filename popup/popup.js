
// Default configuration matches the original hardcoded values
const DEFAULTS = {
    minRatings: 10000,
    minAvg: 4.0
};

document.addEventListener('DOMContentLoaded', restoreOptions);
document.getElementById('saveBtn').addEventListener('click', saveOptions);

function restoreOptions() {
    chrome.storage.sync.get(DEFAULTS, (items) => {
        document.getElementById('minRatings').value = items.minRatings;
        document.getElementById('minAvg').value = items.minAvg;
    });
}

function saveOptions() {
    const minRatings = parseInt(document.getElementById('minRatings').value, 10);
    const minAvg = parseFloat(document.getElementById('minAvg').value);

    chrome.storage.sync.set({
        minRatings: minRatings,
        minAvg: minAvg
    }, () => {
        // Update status to let user know options were saved.
        const status = document.getElementById('status');
        status.textContent = 'Settings saved. Refresh GoodReads page.';
        setTimeout(() => {
            status.textContent = '';
        }, 3000);
    });
}
