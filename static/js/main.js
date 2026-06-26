document.addEventListener('DOMContentLoaded', () => {
    // App State
    let allUpdates = [];
    let selectedUpdate = null;
    let currentFilter = 'all';
    let currentSort = 'newest';
    let searchQuery = '';
    let selectedTemplateStyle = 'spark';

    // DOM Elements
    const feedGridList = document.getElementById('feed-grid-list');
    const feedSkeleton = document.getElementById('feed-skeleton');
    const feedEmptyState = document.getElementById('feed-empty-state');
    
    const btnRefresh = document.getElementById('btn-refresh');
    const refreshIcon = document.getElementById('refresh-icon');
    const searchInput = document.getElementById('search-input');
    const btnClearSearch = document.getElementById('btn-clear-search');
    const sortSelect = document.getElementById('sort-select');
    
    // Filter Pills
    const filterPills = document.querySelectorAll('.filter-pill');
    
    // Sidebar Counts
    const statTotal = document.getElementById('stat-total');
    const countFeature = document.getElementById('count-feature');
    const countChange = document.getElementById('count-change');
    const countAnnouncement = document.getElementById('count-announcement');
    const countIssue = document.getElementById('count-issue');
    const statusIndicator = document.querySelector('.status-indicator');
    
    // Sidebar Breakdown Items (for filtering)
    const breakdownFeature = document.getElementById('filter-stat-feature');
    const breakdownChange = document.getElementById('filter-stat-change');
    const breakdownAnnouncement = document.getElementById('filter-stat-announcement');
    const breakdownIssue = document.getElementById('filter-stat-issue');
    const statTotalCard = document.getElementById('stat-total-card');

    // Tweet Modal Elements
    const tweetModal = document.getElementById('tweet-modal');
    const btnCloseModal = document.getElementById('btn-close-modal');
    const btnCancelTweet = document.getElementById('btn-cancel-tweet');
    const btnSubmitTweet = document.getElementById('btn-submit-tweet');
    const tweetTextarea = document.getElementById('tweet-textarea');
    
    const tweetRefDate = document.getElementById('tweet-ref-date');
    const tweetRefType = document.getElementById('tweet-ref-type');
    const tweetRefSummary = document.getElementById('tweet-ref-summary');
    
    const templateChips = document.querySelectorAll('.template-chip');
    const counterIndicator = document.getElementById('counter-indicator');
    const counterText = document.getElementById('counter-text');
    const charWarning = document.getElementById('char-warning');

    // Toast Notification Element
    const toastContainer = document.getElementById('toast-container');

    // Initialize Lucide Icons
    lucide.createIcons();

    // Helper: Truncate Text for default templates
    function truncateText(text, length) {
        if (!text) return '';
        if (text.length <= length) return text;
        return text.substring(0, length).trim() + '...';
    }

    // Tweet Templates configuration
    const templates = {
        spark: (type, text, link) => `🚀 New BigQuery ${type}!\n\n"${truncateText(text, 150)}"\n\nDetails: ${link}\n\n#GCP #BigQuery #DataWarehouse`,
        info: (type, text, link) => `📢 Google Cloud BigQuery Update [${type}]:\n\n${truncateText(text, 150)}\n\nRead more here: ${link}\n\n#GCP #BigQuery`,
        tech: (type, text, link) => `💻 BQ ${type} Release:\n\n${truncateText(text, 140)}\n\nDocs: ${link}\n\n#BigQuery #SQL #DataWarehouse #Cloud`,
        custom: (type, text, link) => `BigQuery ${type} Update (${tweetRefDate.innerText}):\n\n${truncateText(text, 180)}\n\n${link}`
    };

    // Helper: Toast Notifications
    function showToast(title, message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        let icon = 'info';
        if (type === 'success') icon = 'check-circle';
        if (type === 'error') icon = 'x-circle';
        if (type === 'warning') icon = 'alert-circle';
        
        toast.innerHTML = `
            <div class="toast-icon">
                <i data-lucide="${icon}"></i>
            </div>
            <div class="toast-content">
                <div class="toast-title">${title}</div>
                <div class="toast-message">${message}</div>
            </div>
            <button class="toast-close" aria-label="Close message">
                <i data-lucide="x"></i>
            </button>
        `;
        
        toastContainer.appendChild(toast);
        lucide.createIcons({ attrs: { class: 'lucide-icon' } });
        
        // Setup Close Handler
        const closeBtn = toast.querySelector('.toast-close');
        closeBtn.addEventListener('click', () => {
            toast.style.animation = 'fade-out 0.2s ease forwards';
            setTimeout(() => toast.remove(), 200);
        });
        
        // Auto Remove after 4 seconds
        setTimeout(() => {
            if (toast.parentElement) {
                toast.style.animation = 'fade-out 0.2s ease forwards';
                setTimeout(() => toast.remove(), 200);
            }
        }, 4000);
    }

    // Load Data from API
    async function loadReleaseNotes(forceRefresh = false) {
        statusIndicator.className = 'status-indicator fetching';
        btnRefresh.classList.add('loading');
        feedSkeleton.classList.remove('hidden');
        feedGridList.classList.add('hidden');
        feedEmptyState.classList.add('hidden');
        
        try {
            const url = `/api/release-notes${forceRefresh ? '?refresh=true' : ''}`;
            const response = await fetch(url);
            if (!response.ok) throw new Error('API server returned an error');
            
            const payload = await response.json();
            
            if (payload.status === 'error') {
                throw new Error(payload.message || 'Failed to retrieve release notes.');
            }
            
            allUpdates = payload.data || [];
            
            if (payload.status === 'warning') {
                showToast('Offline Mode', payload.message, 'warning');
            } else if (forceRefresh) {
                showToast('Refreshed Feed', `Successfully fetched ${allUpdates.length} updates.`, 'success');
            }
            
            updateDashboardStats();
            renderFeed();
            
        } catch (error) {
            console.error(error);
            showToast('Sync Error', error.message || 'Could not fetch BigQuery release notes.', 'error');
            feedEmptyState.querySelector('h3').innerText = 'Sync Connection Failed';
            feedEmptyState.querySelector('p').innerText = 'Please check the Flask backend logs or try refreshing again.';
            feedEmptyState.classList.remove('hidden');
        } finally {
            statusIndicator.className = 'status-indicator online';
            btnRefresh.classList.remove('loading');
            feedSkeleton.classList.add('hidden');
        }
    }

    // Update Counts & Sidebar stats
    function updateDashboardStats() {
        statTotal.innerText = allUpdates.length;
        
        const counts = {
            Feature: 0,
            Change: 0,
            Announcement: 0,
            Issue: 0,
            Update: 0
        };
        
        allUpdates.forEach(update => {
            const type = update.type || 'Update';
            if (counts[type] !== undefined) {
                counts[type]++;
            } else {
                counts['Update']++;
            }
        });
        
        countFeature.innerText = counts.Feature;
        countChange.innerText = counts.Change;
        countAnnouncement.innerText = counts.Announcement;
        countIssue.innerText = counts.Issue;
    }

    // Render cards list based on filters/search
    function renderFeed() {
        // Clear previous cards
        feedGridList.innerHTML = '';
        
        // Apply filter
        let filtered = allUpdates;
        if (currentFilter !== 'all') {
            filtered = filtered.filter(item => item.type === currentFilter);
        }
        
        // Apply search
        if (searchQuery.trim() !== '') {
            const query = searchQuery.toLowerCase();
            filtered = filtered.filter(item => 
                item.text.toLowerCase().includes(query) || 
                item.type.toLowerCase().includes(query) ||
                item.date.toLowerCase().includes(query)
            );
        }
        
        // Apply sort
        filtered.sort((a, b) => {
            const dateA = new Date(a.updated);
            const dateB = new Date(b.updated);
            return currentSort === 'newest' ? dateB - dateA : dateA - dateB;
        });

        if (filtered.length === 0) {
            feedEmptyState.classList.remove('hidden');
            feedGridList.classList.add('hidden');
            return;
        }
        
        feedEmptyState.classList.add('hidden');
        feedGridList.classList.remove('hidden');
        
        filtered.forEach((update, idx) => {
            const card = document.createElement('article');
            card.className = 'feed-card';
            card.style.animationDelay = `${idx * 0.05}s`;
            
            // Format type CSS class
            const typeClass = (update.type || 'Update').toLowerCase();
            
            card.innerHTML = `
                <div class="feed-card-header">
                    <div class="feed-card-meta">
                        <span class="type-badge ${typeClass}">${update.type || 'Update'}</span>
                        <time class="feed-card-date" datetime="${update.updated}">
                            <i data-lucide="calendar"></i>
                            ${update.date}
                        </time>
                    </div>
                    <a href="${update.link}" target="_blank" class="original-link" aria-label="Open original Google Cloud release notes on a new tab">
                        <span>Original Notes</span> <i data-lucide="external-link"></i>
                    </a>
                </div>
                <div class="feed-card-body">
                    ${update.html}
                </div>
                <div class="feed-card-footer">
                    <button class="tweet-btn" data-id="${update.id}" aria-label="Select this update to draft a Tweet">
                        <i data-lucide="twitter"></i> Tweet Update
                    </button>
                </div>
            `;
            
            feedGridList.appendChild(card);
        });

        // Re-run Lucide Icons rendering on new dynamic tags
        lucide.createIcons();
        
        // Attach Tweet button handlers
        document.querySelectorAll('.tweet-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const updateId = btn.getAttribute('data-id');
                const update = allUpdates.find(item => item.id === updateId);
                if (update) openTweetModal(update);
            });
        });
    }

    // Filter Navigation handlers
    function selectFilter(filterValue) {
        currentFilter = filterValue;
        
        // Highlight corresponding filter pill
        filterPills.forEach(pill => {
            const pillFilter = pill.getAttribute('data-filter');
            if (pillFilter === filterValue) {
                pill.classList.add('active');
                pill.setAttribute('aria-checked', 'true');
            } else {
                pill.classList.remove('active');
                pill.setAttribute('aria-checked', 'false');
            }
        });
        
        renderFeed();
    }

    // Event Listeners for Filters
    filterPills.forEach(pill => {
        pill.addEventListener('click', () => {
            selectFilter(pill.getAttribute('data-filter'));
        });
    });

    // Sidebar breakdown item clicks
    breakdownFeature.addEventListener('click', () => selectFilter('Feature'));
    breakdownChange.addEventListener('click', () => selectFilter('Change'));
    breakdownAnnouncement.addEventListener('click', () => selectFilter('Announcement'));
    breakdownIssue.addEventListener('click', () => selectFilter('Issue'));
    statTotalCard.addEventListener('click', () => selectFilter('all'));

    // Search Box handlers
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        if (searchQuery.trim() !== '') {
            btnClearSearch.classList.add('active');
        } else {
            btnClearSearch.classList.remove('active');
        }
        renderFeed();
    });

    btnClearSearch.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        btnClearSearch.classList.remove('active');
        renderFeed();
    });

    // Sorting selector handler
    sortSelect.addEventListener('change', (e) => {
        currentSort = e.target.value;
        renderFeed();
    });

    // Refresh Feed Button
    btnRefresh.addEventListener('click', () => {
        loadReleaseNotes(true);
    });

    // ==========================================
    // TWEET MODAL FUNCTIONS
    // ==========================================
    
    function openTweetModal(update) {
        selectedUpdate = update;
        
        // Populate metadata
        tweetRefDate.innerText = update.date;
        tweetRefType.innerText = update.type;
        tweetRefType.className = `type-badge ${update.type.toLowerCase()}`;
        tweetRefSummary.innerText = update.text;
        
        // Reset template styles to 'spark'
        selectedTemplateStyle = 'spark';
        templateChips.forEach(chip => {
            if (chip.getAttribute('data-style') === 'spark') {
                chip.classList.add('active');
            } else {
                chip.classList.remove('active');
            }
        });
        
        // Build template
        buildTweetTemplateContent();
        
        // Display Modal
        tweetModal.classList.remove('hidden');
        document.body.style.overflow = 'hidden'; // block page scrolling
        
        tweetTextarea.focus();
    }

    function buildTweetTemplateContent() {
        if (!selectedUpdate) return;
        const generator = templates[selectedTemplateStyle];
        tweetTextarea.value = generator(
            selectedUpdate.type,
            selectedUpdate.text,
            selectedUpdate.link
        );
        updateCharacterCount();
    }

    function closeTweetModal() {
        tweetModal.classList.add('hidden');
        document.body.style.overflow = ''; // restore scrolling
        selectedUpdate = null;
    }

    function updateCharacterCount() {
        const text = tweetTextarea.value;
        const count = text.length;
        
        // Display characters remaining relative to standard Twitter limit (280)
        const remaining = 280 - count;
        counterText.innerText = remaining;
        
        // Compute circular ring offset (radius is 14, circumference is ~88)
        const maxPercent = Math.min(count / 280, 1.2);
        const dashoffset = 88 - (88 * maxPercent);
        counterIndicator.style.strokeDashoffset = Math.max(dashoffset, 0);

        // Circular ring color states
        if (count > 280) {
            counterIndicator.style.stroke = '#ef4444'; // Red
            counterText.style.color = '#ef4444';
            charWarning.classList.remove('hidden');
            charWarning.classList.add('error');
            charWarning.querySelector('span').innerText = `Exceeds standard 280-character limit by ${count - 280} chars!`;
        } else if (count >= 260) {
            counterIndicator.style.stroke = '#f59e0b'; // Amber warning
            counterText.style.color = '#f59e0b';
            charWarning.classList.remove('hidden');
            charWarning.classList.remove('error');
            charWarning.querySelector('span').innerText = 'Close to standard 280-character limit.';
        } else {
            counterIndicator.style.stroke = '#1d9bf0'; // Twitter Blue
            counterText.style.color = '#6b7280'; // Gray
            charWarning.classList.add('hidden');
        }
    }

    // Modal Template Chip Clicks
    templateChips.forEach(chip => {
        chip.addEventListener('click', () => {
            templateChips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            selectedTemplateStyle = chip.getAttribute('data-style');
            buildTweetTemplateContent();
        });
    });

    // Close Modal event listeners
    btnCloseModal.addEventListener('click', closeTweetModal);
    btnCancelTweet.addEventListener('click', closeTweetModal);
    
    // Close modal on escape keypress
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !tweetModal.classList.contains('hidden')) {
            closeTweetModal();
        }
    });

    // Click outside modal card to close
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) {
            closeTweetModal();
        }
    });

    // Monitor typing count changes
    tweetTextarea.addEventListener('input', updateCharacterCount);

    // Share Tweet click handler
    btnSubmitTweet.addEventListener('click', () => {
        const text = tweetTextarea.value.trim();
        if (text === '') {
            showToast('Warning', 'Tweet draft cannot be empty.', 'warning');
            return;
        }
        
        // Build Twitter Web Intent link
        const twitterIntentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
        
        // Open link on new tab
        window.open(twitterIntentUrl, '_blank', 'noopener,noreferrer');
        
        showToast('Shared', 'Opened Twitter Composer in a new tab.', 'success');
        closeTweetModal();
    });

    // Initial load
    loadReleaseNotes();
});
