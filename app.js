/* ==========================================================================
   SnipText Pro JavaScript - Desktop-Grade IDE Web App Engine
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    // ---------------------------- State Management ---------------------------- //
    let tabs = [];
    let activeTabId = null;
    let workspaceHandle = null;
    let fileList = []; // Array of { name, handle } or { name, isVirtual: true }
    
    // Auto-save interval in milliseconds (300 seconds = 5 minutes)
    const AUTO_SAVE_INTERVAL = 300000;
    
    // Virtual Workspace files (fallback when Directory Access API is not used/supported)
    let virtualFiles = {
        "example.py": "def greet(name):\n    # This is a sample Python script\n    message = f\"Hello, {name}! Welcome to SnipText Pro.\"\n    print(message)\n    return True\n\ngreet(\"Developer\")\n",
        "notes.txt": "📝 SnipText Pro Web Notes\n\nFeatures to test:\n- Multi-tab management\n- Local Directory Access (click 'Open Workspace Folder')\n- Theme toggle\n- Real-time syntax highlighting for Python\n- Caret line/column status tracking\n- Find/Search text utility\n",
        "factorial.py": "def factorial(n):\n    if n <= 1:\n        return 1\n    return n * factorial(n - 1)\n\nnum = 5\nprint(f\"The factorial of {num} is {factorial(num)}\")\n"
    };

    // ---------------------------- DOM References ---------------------------- //
    const body = document.body;
    const btnNewTab = document.getElementById('btn-new-tab');
    const btnOpenFile = document.getElementById('btn-open-file');
    const btnSaveFile = document.getElementById('btn-save-file');
    const btnCut = document.getElementById('btn-cut');
    const btnCopy = document.getElementById('btn-copy');
    const btnPaste = document.getElementById('btn-paste');
    const btnFind = document.getElementById('btn-find');
    const btnInsertDatetime = document.getElementById('btn-insert-datetime');
    const btnThemeToggle = document.getElementById('btn-theme-toggle');
    const btnOpenWorkspace = document.getElementById('btn-open-workspace');
    
    const workspaceName = document.getElementById('workspace-name');
    const fileListEl = document.getElementById('file-list');
    const tabBar = document.getElementById('tab-bar');
    
    const editorTextarea = document.getElementById('editor-textarea');
    const highlightCode = document.getElementById('highlighting-code');
    const editorBackdrop = document.querySelector('.editor-backdrop');
    
    const statusMessage = document.getElementById('status-message');
    const statusCaret = document.getElementById('status-caret');
    const statusCounts = document.getElementById('status-counts');
    const lineNumbers = document.getElementById('line-numbers');
    const toastContainer = document.getElementById('toast-container');
    const cursorGlow = document.getElementById('cursor-glow');
    
    const findModal = document.getElementById('find-modal');
    const findInput = document.getElementById('find-input');
    const btnCloseFind = document.getElementById('btn-close-find');
    const btnDoFind = document.getElementById('btn-do-find');
    const findResultsCount = document.getElementById('find-results-count');
    const fileInputHelper = document.getElementById('file-input-helper');

    // ---------------------------- Python Keywords List ---------------------------- //
    const pythonKeywords = [
        'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 
        'break', 'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 
        'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 
        'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'try', 
        'while', 'with', 'yield'
    ];
    
    const pythonBuiltins = [
        'print', 'len', 'range', 'str', 'int', 'float', 'list', 'dict', 'set', 
        'tuple', 'open', 'type', 'dir', 'id', 'sum', 'min', 'max', 'abs', 
        'enumerate', 'zip', 'map', 'filter', 'input', 'super'
    ];

    // ---------------------------- Syntax Highlighting Engine ---------------------------- //
    function escapeHTML(text) {
        return text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function highlightPython(text, searchWord = '') {
        if (!text) return '&nbsp;';

        const keywordSet = new Set(pythonKeywords);
        const builtinSet = new Set(pythonBuiltins);
        const tokenRegex = /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(#[^\n]*)|\b(def|class)(\s+)(\w+)\b|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_]\w*)\b/g;

        let result = '';
        let lastIndex = 0;
        let match;

        while ((match = tokenRegex.exec(text)) !== null) {
            result += escapeHTML(text.slice(lastIndex, match.index));
            if (match[1]) {
                result += `<span class="token-string">${escapeHTML(match[1])}</span>`;
            } else if (match[2]) {
                result += `<span class="token-comment">${escapeHTML(match[2])}</span>`;
            } else if (match[3]) {
                result += `<span class="token-keyword">${escapeHTML(match[3])}</span>${escapeHTML(match[4])}<span class="token-def">${escapeHTML(match[5])}</span>`;
            } else if (match[6]) {
                result += `<span class="token-number">${escapeHTML(match[6])}</span>`;
            } else if (match[7]) {
                const word = match[7];
                if (keywordSet.has(word)) {
                    result += `<span class="token-keyword">${escapeHTML(word)}</span>`;
                } else if (builtinSet.has(word)) {
                    result += `<span class="token-builtin">${escapeHTML(word)}</span>`;
                } else {
                    result += escapeHTML(word);
                }
            }
            lastIndex = tokenRegex.lastIndex;
        }
        result += escapeHTML(text.slice(lastIndex));

        if (searchWord) {
            const escapedWord = escapeHTML(searchWord).replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
            const searchRegex = new RegExp(`(${escapedWord})`, 'gi');
            // Only replace inside text nodes (outside HTML tags)
            result = result.replace(/(<[^>]+>)|([^<]+)/g, (m, tag, textNode) => {
                if (tag) return tag;
                return textNode.replace(searchRegex, '<span class="token-found">$1</span>');
            });
        }

        return result;
    }

    function updateHighlighting() {
        const text = editorTextarea.value;
        const searchWord = findInput.value;
        
        // Render to backdrop
        highlightCode.innerHTML = highlightPython(text, searchWord);
    }

    // Sync scroll of textarea, backdrop, and line numbers
    editorTextarea.addEventListener('scroll', () => {
        editorBackdrop.scrollTop = editorTextarea.scrollTop;
        editorBackdrop.scrollLeft = editorTextarea.scrollLeft;
        if (lineNumbers) lineNumbers.scrollTop = editorTextarea.scrollTop;
    });

    function updateLineNumbers() {
        if (!lineNumbers) return;
        const lineCount = Math.max(1, editorTextarea.value.split('\n').length);
        let nums = '';
        for (let i = 1; i <= lineCount; i++) {
            nums += i + (i < lineCount ? '\n' : '');
        }
        lineNumbers.textContent = nums;
    }

    function updateCounts() {
        if (!statusCounts) return;
        const text = editorTextarea.value;
        const chars = text.length;
        const words = text.trim() ? text.trim().split(/\s+/).length : 0;
        statusCounts.textContent = `${words} ${words === 1 ? 'word' : 'words'}, ${chars} ${chars === 1 ? 'char' : 'chars'}`;
    }

    // ---------------------------- Caret Position Tracker ---------------------------- //
    function updateCaretStatus() {
        const text = editorTextarea.value;
        const selectionStart = editorTextarea.selectionStart;
        const textBeforeCaret = text.substring(0, selectionStart);
        
        const lines = textBeforeCaret.split('\n');
        const currentLine = lines.length;
        const currentCol = lines[lines.length - 1].length + 1;
        
        statusCaret.textContent = `Line ${currentLine}, Column ${currentCol}`;
    }

    // ---------------------------- Tab Controller ---------------------------- //
    function renderTabs() {
        tabBar.innerHTML = '';
        tabs.forEach(tab => {
            const tabEl = document.createElement('button');
            tabEl.className = `editor-tab ${tab.id === activeTabId ? 'active' : ''}`;
            tabEl.setAttribute('role', 'tab');
            tabEl.setAttribute('aria-selected', tab.id === activeTabId);
            
            const titleSpan = document.createElement('span');
            titleSpan.textContent = ` ${tab.title}${tab.isModified ? ' *' : ''} `;
            tabEl.appendChild(titleSpan);
            
            const closeBtn = document.createElement('span');
            closeBtn.className = 'tab-close-btn';
            closeBtn.innerHTML = '&times;';
            closeBtn.title = 'Close tab';
            closeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                closeTab(tab.id);
            });
            
            tabEl.appendChild(closeBtn);
            tabEl.addEventListener('click', () => switchTab(tab.id));
            
            tabBar.appendChild(tabEl);
        });
    }

    function createNewTab(title = 'Untitled', content = '', fileHandle = null) {
        const newId = Date.now().toString() + Math.random().toString(36).substr(2, 5);
        const newTab = {
            id: newId,
            title: title,
            content: content,
            isModified: false,
            handle: fileHandle
        };
        
        tabs.push(newTab);
        activeTabId = newId;
        
        renderTabs();
        loadTabContent(newTab);
        showStatusMessage(`Created tab: ${title}`);
    }

    function switchTab(tabId) {
        if (activeTabId === tabId) return;
        
        // Save current text to active tab state
        const currentTab = tabs.find(t => t.id === activeTabId);
        if (currentTab) {
            currentTab.content = editorTextarea.value;
        }
        
        activeTabId = tabId;
        const newActiveTab = tabs.find(t => t.id === activeTabId);
        if (newActiveTab) {
            loadTabContent(newActiveTab);
        }
        renderTabs();
    }

    function loadTabContent(tab) {
        editorTextarea.value = tab.content;
        editorTextarea.disabled = false;
        updateHighlighting();
        updateLineNumbers();
        updateCounts();
        updateCaretStatus();
        editorTextarea.focus();
    }

    function closeTab(tabId) {
        const targetIndex = tabs.findIndex(t => t.id === tabId);
        if (targetIndex === -1) return;
        
        const tab = tabs[targetIndex];
        
        if (tab.isModified) {
            const confirmClose = confirm(`Do you want to save changes to "${tab.title}" before closing?`);
            if (confirmClose) {
                // Save and then close
                saveTab(tab).then(() => {
                    finalizeClose(tabId, targetIndex);
                });
                return;
            }
        }
        
        finalizeClose(tabId, targetIndex);
    }

    function finalizeClose(tabId, index) {
        tabs.splice(index, 1);
        
        if (tabs.length === 0) {
            createNewTab();
        } else if (activeTabId === tabId) {
            // Select the neighboring tab
            const nextActiveIndex = Math.max(0, index - 1);
            activeTabId = tabs[nextActiveIndex].id;
            loadTabContent(tabs[nextActiveIndex]);
        }
        
        renderTabs();
    }

    // ---------------------------- File Access and Directory Explorer ---------------------------- //
    
    // Load virtual file system items initially
    function populateVirtualWorkspace() {
        workspaceName.textContent = "Local Virtual Drive";
        fileList = Object.keys(virtualFiles).map(name => ({
            name: name,
            isVirtual: true
        }));
        renderWorkspaceFiles();
    }

    function renderWorkspaceFiles() {
        fileListEl.innerHTML = '';
        if (fileList.length === 0) {
            const emptyEl = document.createElement('li');
            emptyEl.className = 'file-item-empty';
            emptyEl.textContent = '(No files in this folder)';
            fileListEl.appendChild(emptyEl);
            return;
        }

        fileList.forEach(file => {
            const li = document.createElement('li');
            li.className = 'file-item';
            
            // Check if active tab is opened for this file
            const tabForFile = tabs.find(t => {
                if (file.isVirtual) {
                    return t.title === file.name && !t.handle;
                } else if (t.handle && file.handle) {
                    return t.handle.name === file.handle.name;
                }
                return false;
            });
            if (tabForFile && tabForFile.id === activeTabId) {
                li.classList.add('active');
            }

            li.innerHTML = `<span>📄</span> ${file.name}`;
            li.addEventListener('dblclick', () => openWorkspaceFile(file));
            fileListEl.appendChild(li);
        });
    }

    async function openWorkspaceFile(file) {
        // If already open, switch to that tab
        const openTab = tabs.find(t => {
            if (file.isVirtual) {
                return t.title === file.name && !t.handle;
            } else if (t.handle && file.handle) {
                return t.handle.name === file.handle.name;
            }
            return false;
        });

        if (openTab) {
            switchTab(openTab.id);
            return;
        }

        if (file.isVirtual) {
            createNewTab(file.name, virtualFiles[file.name]);
        } else {
            try {
                const loadedFile = await file.handle.getFile();
                const content = await loadedFile.text();
                createNewTab(file.name, content, file.handle);
            } catch (err) {
                alert(`Failed to read file: ${err.message}`);
            }
        }
        renderWorkspaceFiles();
    }

    // Directory Browser Action
    btnOpenWorkspace.addEventListener('click', async () => {
        try {
            if (typeof window.showDirectoryPicker !== 'function') {
                alert("Directory Access API is not supported in this browser. Showing virtual folder instead.");
                populateVirtualWorkspace();
                return;
            }
            
            const handle = await window.showDirectoryPicker();
            workspaceHandle = handle;
            workspaceName.textContent = handle.name;
            fileList = [];
            
            for await (const entry of handle.values()) {
                if (entry.kind === 'file') {
                    // Hide workspace runtime binary files / scripts / git folders
                    if (entry.name === 'SnipText_Pro.py' || entry.name === 'SnipText-Pro.py' || entry.name === 'main.py' || entry.name.startsWith('.')) {
                        continue;
                    }
                    fileList.push({
                        name: entry.name,
                        handle: entry,
                        isVirtual: false
                    });
                }
            }
            
            // Sort files alphabetically
            fileList.sort((a, b) => a.name.localeCompare(b.name));
            renderWorkspaceFiles();
            showStatusMessage(`Workspace directory loaded: ${handle.name}`);
        } catch (err) {
            if (err.name !== 'AbortError') {
                console.error(err);
                alert(`Error opening workspace: ${err.message}`);
            }
        }
    });

    // Individual file opening helper
    btnOpenFile.addEventListener('click', () => {
        if (typeof window.showOpenFilePicker === 'function') {
            window.showOpenFilePicker({
                types: [{
                    description: 'Text Files',
                    accept: {
                        'text/plain': ['.txt', '.py', '.js', '.css', '.html', '.md']
                    }
                }],
                multiple: false
            }).then(async ([handle]) => {
                const file = await handle.getFile();
                const text = await file.text();
                createNewTab(file.name, text, handle);
            }).catch(err => {
                if (err.name !== 'AbortError') alert(err.message);
            });
        } else {
            // Fallback for standard files
            fileInputHelper.click();
        }
    });

    fileInputHelper.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (evt) => {
                createNewTab(file.name, evt.target.result);
            };
            reader.readAsText(file);
        }
    });

    // ---------------------------- Save Actions ---------------------------- //
    async function saveTab(tab) {
        // Sync textarea with state if it's the active tab
        if (tab.id === activeTabId) {
            tab.content = editorTextarea.value;
        }

        if (tab.handle) {
            try {
                const writable = await tab.handle.createWritable();
                await writable.write(tab.content);
                await writable.close();
                tab.isModified = false;
                showStatusMessage(`Saved: ${tab.title}`);
                renderTabs();
                return true;
            } catch (err) {
                console.error(err);
                alert(`Error writing to local file: ${err.message}. Saving via fallback instead.`);
            }
        }

        // Show save picker or direct download fallback
        if (typeof window.showSaveFilePicker === 'function') {
            try {
                const handle = await window.showSaveFilePicker({
                    suggestedName: tab.title,
                    types: [{
                        description: 'Text Files',
                        accept: { 'text/plain': ['.txt', '.py'] }
                    }]
                });
                const writable = await handle.createWritable();
                await writable.write(tab.content);
                await writable.close();
                
                tab.handle = handle;
                tab.title = handle.name;
                tab.isModified = false;
                
                // Add to active explorer listing if applicable
                if (!workspaceHandle) {
                    fileList.push({ name: handle.name, handle: handle, isVirtual: false });
                    renderWorkspaceFiles();
                }
                
                showStatusMessage(`Saved: ${tab.title}`);
                renderTabs();
                return true;
            } catch (err) {
                if (err.name !== 'AbortError') alert(err.message);
                return false;
            }
        } else {
            // Trigger standard browser download link
            try {
                const blob = new Blob([tab.content], { type: 'text/plain;charset=utf-8' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = tab.title.includes('.') ? tab.title : `${tab.title}.txt`;
                a.click();
                URL.revokeObjectURL(url);
                
                tab.isModified = false;
                showStatusMessage(`File download triggered: ${tab.title}`);
                renderTabs();
                return true;
            } catch (err) {
                alert(`Download save failed: ${err.message}`);
                return false;
            }
        }
    }

    btnSaveFile.addEventListener('click', () => {
        const activeTab = tabs.find(t => t.id === activeTabId);
        if (activeTab) {
            saveTab(activeTab);
        }
    });

    // ---------------------------- Keyboard & Cursor Bindings ---------------------------- //
    editorTextarea.addEventListener('input', () => {
        const activeTab = tabs.find(t => t.id === activeTabId);
        if (activeTab) {
            if (!activeTab.isModified) {
                activeTab.isModified = true;
                renderTabs();
            }
        }
        updateHighlighting();
        updateLineNumbers();
        updateCounts();
        updateCaretStatus();
    });

    editorTextarea.addEventListener('keyup', updateCaretStatus);
    editorTextarea.addEventListener('click', updateCaretStatus);

    // Support indenting with Tab key inside textarea
    editorTextarea.addEventListener('keydown', (e) => {
        if (e.key === 'Tab') {
            e.preventDefault();
            const start = editorTextarea.selectionStart;
            const end = editorTextarea.selectionEnd;
            const value = editorTextarea.value;
            
            editorTextarea.value = value.substring(0, start) + "    " + value.substring(end);
            editorTextarea.selectionStart = editorTextarea.selectionEnd = start + 4;
            
            // Trigger input handlers
            const activeTab = tabs.find(t => t.id === activeTabId);
            if (activeTab && !activeTab.isModified) {
                activeTab.isModified = true;
                renderTabs();
            }
            updateHighlighting();
        }
    });

    // Keyboard Shortcuts
    window.addEventListener('keydown', (e) => {
        // Alt + N: New tab
        if (e.altKey && e.key.toLowerCase() === 'n') {
            e.preventDefault();
            createNewTab();
        }
        // Alt + O: Open file
        if (e.altKey && e.key.toLowerCase() === 'o') {
            e.preventDefault();
            btnOpenFile.click();
        }
        // Alt + S: Save file
        if (e.altKey && e.key.toLowerCase() === 's') {
            e.preventDefault();
            btnSaveFile.click();
        }
        // Alt + F: Find
        if (e.altKey && e.key.toLowerCase() === 'f') {
            e.preventDefault();
            btnFind.click();
        }
    });

    // Clipboard simulations (web security does not allow direct paste without permissions, so we fall back to native operations)
    btnCut.addEventListener('click', () => {
        editorTextarea.focus();
        document.execCommand('cut');
        showStatusMessage("Cut text");
    });
    
    btnCopy.addEventListener('click', () => {
        editorTextarea.focus();
        document.execCommand('copy');
        showStatusMessage("Copied text to clipboard");
    });
    
    btnPaste.addEventListener('click', () => {
        editorTextarea.focus();
        navigator.clipboard.readText().then(text => {
            const start = editorTextarea.selectionStart;
            const end = editorTextarea.selectionEnd;
            const val = editorTextarea.value;
            editorTextarea.value = val.substring(0, start) + text + val.substring(end);
            updateHighlighting();
            showStatusMessage("Pasted text");
        }).catch(err => {
            alert("To paste, please use Ctrl+V / Cmd+V shortcuts inside the editor canvas.");
        });
    });

    // Date/Time Stamp
    btnInsertDatetime.addEventListener('click', () => {
        const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
        const start = editorTextarea.selectionStart;
        const end = editorTextarea.selectionEnd;
        const val = editorTextarea.value;
        
        editorTextarea.value = val.substring(0, start) + nowStr + val.substring(end);
        editorTextarea.selectionStart = editorTextarea.selectionEnd = start + nowStr.length;
        
        const activeTab = tabs.find(t => t.id === activeTabId);
        if (activeTab && !activeTab.isModified) {
            activeTab.isModified = true;
            renderTabs();
        }
        updateHighlighting();
        editorTextarea.focus();
    });

    // ---------------------------- Find Utility ---------------------------- //
    btnFind.addEventListener('click', () => {
        findModal.classList.add('open');
        findInput.focus();
    });

    btnCloseFind.addEventListener('click', () => {
        findModal.classList.remove('open');
        updateHighlighting();
    });

    btnDoFind.addEventListener('click', () => {
        const query = findInput.value;
        if (!query) {
            findResultsCount.textContent = 'No matches';
            updateHighlighting();
            return;
        }

        const text = editorTextarea.value;
        const regex = new RegExp(query.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&'), 'gi');
        const matches = text.match(regex);
        
        if (matches) {
            findResultsCount.textContent = `${matches.length} matches found`;
        } else {
            findResultsCount.textContent = '0 matches found';
        }
        
        updateHighlighting();
    });

    findInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            btnDoFind.click();
        }
    });

    // Close modal on escape
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && findModal.classList.contains('open')) {
            btnCloseFind.click();
        }
    });

    // ---------------------------- Theme Toggle Engine ---------------------------- //
    function toggleTheme() {
        const isDark = body.classList.contains('theme-dark');
        if (isDark) {
            body.classList.replace('theme-dark', 'theme-light');
            localStorage.setItem('sniptext-theme', 'light');
        } else {
            body.classList.replace('theme-light', 'theme-dark');
            localStorage.setItem('sniptext-theme', 'dark');
        }
    }

    btnThemeToggle.addEventListener('click', toggleTheme);

    // Initial theme detection
    const savedTheme = localStorage.getItem('sniptext-theme');
    if (savedTheme === 'dark') {
        body.classList.replace('theme-light', 'theme-dark');
    }

    // ---------------------------- Asynchronous Auto-Save ---------------------------- //
    function runAutoSave() {
        // Sync active tab text content
        const activeTab = tabs.find(t => t.id === activeTabId);
        if (activeTab) {
            activeTab.content = editorTextarea.value;
        }

        // Loop through all tabs
        tabs.forEach(tab => {
            if (tab.isModified) {
                // If it has a local file handle, save it back quietly
                if (tab.handle) {
                    saveTab(tab);
                } else {
                    // For unsaved tabs, write to browser LocalStorage draft so users don't lose work
                    localStorage.setItem(`sniptext-draft-${tab.title}`, tab.content);
                    showStatusMessage(`Auto-saved draft: ${tab.title}`);
                }
            }
        });
    }

    setInterval(runAutoSave, AUTO_SAVE_INTERVAL);

    // ---------------------------- System Status Messages & Toasts ---------------------------- //
    function showStatusMessage(msg) {
        statusMessage.textContent = msg;
        if (toastContainer) {
            const toast = document.createElement('div');
            toast.className = 'toast';
            toast.textContent = msg;
            toastContainer.appendChild(toast);

            if (window.gsap) {
                gsap.fromTo(
                    toast,
                    { y: 14, opacity: 0, scale: 0.96 },
                    { y: 0, opacity: 1, scale: 1, duration: 0.25, ease: 'power3.out' }
                );
                setTimeout(() => {
                    gsap.to(toast, {
                        y: 10,
                        opacity: 0,
                        duration: 0.25,
                        ease: 'power2.in',
                        onComplete: () => toast.remove()
                    });
                }, 2600);
            } else {
                setTimeout(() => toast.remove(), 2800);
            }
        }
        setTimeout(() => {
            if (statusMessage.textContent === msg) {
                statusMessage.textContent = 'Ready';
            }
        }, 5000);
    }

    // ---------------------------- GSAP 3.15.1 Motion & Cursor Effects ---------------------------- //
    function initAnimations() {
        if (!window.gsap) return;
        const mm = gsap.matchMedia();

        mm.add('(prefers-reduced-motion: no-preference)', () => {
            const ctx = gsap.context(() => {
                // Entrance choreography
                gsap.from('#app-header', { y: -14, opacity: 0, duration: 0.45, ease: 'power3.out' });
                gsap.from('.toolbar-btn', { y: -8, opacity: 0, duration: 0.35, stagger: 0.03, ease: 'power2.out', clearProps: 'transform' });
                gsap.from('#sidebar', { x: -18, opacity: 0, duration: 0.45, delay: 0.08, ease: 'power3.out' });
                gsap.from('#main-editor', { opacity: 0, duration: 0.45, delay: 0.12, ease: 'power2.out' });

                // Smooth mouse cursor glow using gsap.quickTo
                if (cursorGlow) {
                    const xTo = gsap.quickTo(cursorGlow, 'x', { duration: 0.35, ease: 'power3.out' });
                    const yTo = gsap.quickTo(cursorGlow, 'y', { duration: 0.35, ease: 'power3.out' });
                    window.addEventListener('mousemove', (e) => {
                        xTo(e.clientX);
                        yTo(e.clientY);
                    }, { passive: true });
                }

                // Button hover sheen, tactile press & ripple
                const buttons = document.querySelectorAll('.toolbar-btn, .workspace-btn, .modal-btn');
                buttons.forEach(btn => {
                    btn.addEventListener('mousemove', (e) => {
                        const rect = btn.getBoundingClientRect();
                        btn.style.setProperty('--mx', `${e.clientX - rect.left}px`);
                        btn.style.setProperty('--my', `${e.clientY - rect.top}px`);
                    });
                    btn.addEventListener('mouseenter', () => {
                        gsap.to(btn, { y: -1, duration: 0.16, ease: 'power2.out' });
                    });
                    btn.addEventListener('mouseleave', () => {
                        gsap.to(btn, { y: 0, scale: 1, duration: 0.2, ease: 'power2.out' });
                    });
                    btn.addEventListener('mousedown', (e) => {
                        gsap.to(btn, { scale: 0.96, duration: 0.08, ease: 'power2.out' });
                        const rect = btn.getBoundingClientRect();
                        const ripple = document.createElement('span');
                        ripple.className = 'btn-ripple';
                        const size = Math.max(rect.width, rect.height);
                        ripple.style.width = ripple.style.height = `${size}px`;
                        ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
                        ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
                        btn.appendChild(ripple);
                        setTimeout(() => ripple.remove(), 600);
                    });
                    btn.addEventListener('mouseup', () => {
                        gsap.to(btn, { scale: 1, duration: 0.16, ease: 'back.out(2)' });
                    });
                });

                // Spin theme toggle icon on click
                btnThemeToggle.addEventListener('click', () => {
                    const icon = btnThemeToggle.querySelector('.btn-icon');
                    if (icon) {
                        gsap.fromTo(icon, { rotation: 0 }, { rotation: 360, duration: 0.5, ease: 'power2.out' });
                    }
                });
            });
            return () => ctx.revert();
        });

        mm.add('(prefers-reduced-motion: reduce)', () => {
            if (cursorGlow) cursorGlow.style.display = 'none';
        });
    }

    // ---------------------------- App Initialization ---------------------------- //
    populateVirtualWorkspace();
    createNewTab('Untitled', "def main():\n    print(\"Welcome to SnipText Pro!\")\n\nif __name__ == '__main__':\n    main()\n");
    initAnimations();
});
