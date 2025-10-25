// Notes Application with Advanced Features
class NotionProApp {
    constructor() {
        this.notes = JSON.parse(localStorage.getItem('notes')) || [];
        this.tags = JSON.parse(localStorage.getItem('tags')) || [
            { name: 'Work', color: '#6c5ce7' },
            { name: 'Personal', color: '#fd79a8' },
            { name: 'Ideas', color: '#00b894' },
            { name: 'To-Do', color: '#fdcb6e' },
            { name: 'Important', color: '#d63031' }
        ];
        this.currentNote = null;
        this.currentFilter = 'all';
        this.searchQuery = '';
        this.activeTags = [];
        this.reminders = JSON.parse(localStorage.getItem('reminders')) || [];
        
        this.initializeApp();
        this.checkReminders();
        this.startReminderChecker();
    }
    
    initializeApp() {
        this.bindEvents();
        this.renderTags();
        this.renderNotes();
        this.updateStats();
    }
    
    bindEvents() {
        // Navigation - FIXED: Clear active tags when navigating
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
                e.currentTarget.classList.add('active');
                this.currentFilter = e.currentTarget.dataset.filter;
                document.getElementById('currentView').textContent = e.currentTarget.querySelector('span').textContent;
                
                // Clear active tags when switching navigation
                this.activeTags = [];
                this.renderTags();
                this.renderNotes();
            });
        });
        
        // Search
        document.getElementById('searchInput').addEventListener('input', (e) => {
            this.searchQuery = e.target.value.toLowerCase();
            this.renderNotes();
        });
        
        // New Note
        document.getElementById('newNoteBtn').addEventListener('click', () => {
            this.createNewNote();
        });
        
        // Save Note
        document.getElementById('saveNoteBtn').addEventListener('click', () => {
            this.saveNote();
        });
        
        // Close Editor
        document.getElementById('closeEditorBtn').addEventListener('click', () => {
            this.closeEditor();
        });
        
        // Delete Note
        document.getElementById('deleteNoteBtn').addEventListener('click', () => {
            if (this.currentNote) {
                this.deleteNote(this.currentNote.id);
            }
        });
        
        // Favorite Note
        document.getElementById('favoriteBtn').addEventListener('click', () => {
            if (this.currentNote) {
                this.toggleFavorite(this.currentNote.id);
            }
        });
        
        // Archive Note
        document.getElementById('archiveBtn').addEventListener('click', () => {
            if (this.currentNote) {
                this.toggleArchive(this.currentNote.id);
            }
        });
        
        // Download PDF
        document.getElementById('downloadBtn').addEventListener('click', () => {
            if (this.currentNote) {
                this.downloadAsPDF();
            }
        });
        
        // Reminder
        document.getElementById('reminderBtn').addEventListener('click', () => {
            this.toggleReminderSection();
        });
        
        document.getElementById('setReminderBtn').addEventListener('click', () => {
            this.setReminder();
        });
        
        // Tag Input with Autocomplete
        const tagInput = document.getElementById('tagInput');
        tagInput.addEventListener('input', (e) => {
            this.showTagSuggestions(e.target);
        });
        
        tagInput.addEventListener('focus', (e) => {
            this.showTagSuggestions(e.target);
        });
        
        tagInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && e.target.value.trim()) {
                this.addTagToNote(e.target.value.trim());
                e.target.value = '';
                this.hideTagSuggestions();
            } else if (e.key === 'Escape') {
                this.hideTagSuggestions();
            }
        });
        
        // Close suggestions when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.tag-input-container')) {
                this.hideTagSuggestions();
            }
        });
        
        // Font and Background Changes
        document.getElementById('fontSelect').addEventListener('change', (e) => {
            this.applyFont(e.target.value);
        });
        
        document.getElementById('textColor').addEventListener('input', (e) => {
            this.applyTextColor(e.target.value);
        });
        
        document.getElementById('bgSelect').addEventListener('change', (e) => {
            this.applyBackground(e.target.value);
        });
        
        // Theme Toggle
        document.getElementById('themeToggle').addEventListener('click', () => {
            this.toggleTheme();
        });
        
        // Add Tag Modal
        document.getElementById('addTagBtn').addEventListener('click', () => {
            this.openAddTagModal();
        });
        
        document.getElementById('closeTagModal').addEventListener('click', () => {
            this.closeAddTagModal();
        });
        
        document.getElementById('cancelTagBtn').addEventListener('click', () => {
            this.closeAddTagModal();
        });
        
        document.getElementById('saveTagBtn').addEventListener('click', () => {
            this.saveNewTag();
        });
        
        // Reminder Modal
        document.getElementById('closeReminderModal').addEventListener('click', () => {
            this.closeReminderModal();
        });
        
        document.getElementById('dismissReminderBtn').addEventListener('click', () => {
            this.closeReminderModal();
        });
        
        // Archive View Button
        document.getElementById('archiveViewBtn').addEventListener('click', () => {
            this.toggleArchiveView();
        });
        
        // Color options
        document.querySelectorAll('.color-option').forEach(option => {
            option.addEventListener('click', (e) => {
                document.querySelectorAll('.color-option').forEach(opt => opt.classList.remove('active'));
                e.target.classList.add('active');
            });
        });
        
        // Close modals when clicking outside
        document.getElementById('addTagModal').addEventListener('click', (e) => {
            if (e.target.id === 'addTagModal') {
                this.closeAddTagModal();
            }
        });
        
        document.getElementById('reminderModal').addEventListener('click', (e) => {
            if (e.target.id === 'reminderModal') {
                this.closeReminderModal();
            }
        });
    }
    
    // NEW: Tag Autocomplete Methods
    showTagSuggestions(input) {
        const suggestionsContainer = document.getElementById('tagSuggestions');
        const inputValue = input.value.toLowerCase().trim();
        
        if (!inputValue) {
            this.showAllTagSuggestions();
            return;
        }
        
        // Filter existing tags that match input and aren't already added
        const matchingTags = this.tags.filter(tag => 
            tag.name.toLowerCase().includes(inputValue) && 
            !this.currentNote.tags.some(addedTag => addedTag.name === tag.name)
        );
        
        // Check if input matches exactly any existing tag
        const exactMatch = this.tags.find(tag => 
            tag.name.toLowerCase() === inputValue
        );
        
        // Check if this would be a new tag
        const isNewTag = !exactMatch && inputValue.length > 0;
        
        suggestionsContainer.innerHTML = '';
        
        // Show matching existing tags
        matchingTags.slice(0, 5).forEach(tag => {
            const suggestion = document.createElement('div');
            suggestion.className = 'tag-suggestion';
            suggestion.innerHTML = `
                <span>${tag.name}</span>
                <span class="suggestion-tag" style="background-color: ${tag.color}">Existing</span>
            `;
            suggestion.addEventListener('click', () => {
                this.addExistingTagToNote(tag.name);
                input.value = '';
                this.hideTagSuggestions();
            });
            suggestionsContainer.appendChild(suggestion);
        });
        
        // Show "create new tag" option if input doesn't match exactly
        if (isNewTag && inputValue.length > 0) {
            const newTagSuggestion = document.createElement('div');
            newTagSuggestion.className = 'tag-suggestion';
            newTagSuggestion.innerHTML = `
                <span>Create "${inputValue}"</span>
                <span class="suggestion-new-tag">New Tag</span>
            `;
            newTagSuggestion.addEventListener('click', () => {
                this.addTagToNote(inputValue);
                input.value = '';
                this.hideTagSuggestions();
            });
            suggestionsContainer.appendChild(newTagSuggestion);
        }
        
        if (suggestionsContainer.children.length > 0) {
            suggestionsContainer.classList.add('active');
        } else {
            suggestionsContainer.classList.remove('active');
        }
    }
    
    showAllTagSuggestions() {
        const suggestionsContainer = document.getElementById('tagSuggestions');
        const availableTags = this.tags.filter(tag => 
            !this.currentNote.tags.some(addedTag => addedTag.name === tag.name)
        ).slice(0, 8);
        
        suggestionsContainer.innerHTML = '';
        
        if (availableTags.length === 0) {
            suggestionsContainer.classList.remove('active');
            return;
        }
        
        availableTags.forEach(tag => {
            const suggestion = document.createElement('div');
            suggestion.className = 'tag-suggestion';
            suggestion.innerHTML = `
                <span>${tag.name}</span>
                <span class="suggestion-tag" style="background-color: ${tag.color}">Existing</span>
            `;
            suggestion.addEventListener('click', () => {
                this.addExistingTagToNote(tag.name);
                document.getElementById('tagInput').value = '';
                this.hideTagSuggestions();
            });
            suggestionsContainer.appendChild(suggestion);
        });
        
        suggestionsContainer.classList.add('active');
    }
    
    hideTagSuggestions() {
        const suggestionsContainer = document.getElementById('tagSuggestions');
        suggestionsContainer.classList.remove('active');
    }
    
    addExistingTagToNote(tagName) {
        if (!this.currentNote) return;
        
        const tag = this.tags.find(t => t.name === tagName);
        if (tag && !this.currentNote.tags.some(t => t.name === tag.name)) {
            this.currentNote.tags.push(tag);
            this.renderCurrentTags();
        }
    }
    
    createNewNote() {
        this.currentNote = {
            id: Date.now(),
            title: '',
            content: '',
            tags: [],
            favorite: false,
            archived: false,
            font: 'inter',
            textColor: '#2d3436',
            background: 'default',
            reminder: null,
            createdAt: new Date(),
            updatedAt: new Date()
        };
        
        this.openEditor();
    }
    
    openEditor() {
        document.getElementById('noteEditor').classList.add('active');
        document.getElementById('notesGrid').style.display = 'none';
        
        if (this.currentNote) {
            document.getElementById('noteTitle').value = this.currentNote.title;
            document.getElementById('noteContent').value = this.currentNote.content;
            
            // Set font, color, and background
            document.getElementById('fontSelect').value = this.currentNote.font;
            document.getElementById('textColor').value = this.currentNote.textColor;
            document.getElementById('bgSelect').value = this.currentNote.background;
            
            this.applyFont(this.currentNote.font);
            this.applyTextColor(this.currentNote.textColor);
            this.applyBackground(this.currentNote.background);
            
            this.renderCurrentTags();
            
            // Update favorite button
            const favoriteBtn = document.getElementById('favoriteBtn');
            favoriteBtn.innerHTML = this.currentNote.favorite ? 
                '<i class="fas fa-star"></i>' : 
                '<i class="far fa-star"></i>';
            
            // Update archive button
            const archiveBtn = document.getElementById('archiveBtn');
            archiveBtn.innerHTML = this.currentNote.archived ? 
                '<i class="fas fa-box-open"></i>' : 
                '<i class="fas fa-archive"></i>';
            
            // Set reminder info if exists
            if (this.currentNote.reminder) {
                document.getElementById('reminderInfo').textContent = 
                    `Reminder set for: ${new Date(this.currentNote.reminder).toLocaleString()}`;
            } else {
                document.getElementById('reminderInfo').textContent = '';
            }
        }
        
        document.getElementById('noteTitle').focus();
    }
    
    closeEditor() {
        document.getElementById('noteEditor').classList.remove('active');
        document.getElementById('notesGrid').style.display = 'grid';
        this.currentNote = null;
        this.renderNotes();
    }
    
    saveNote() {
        if (!this.currentNote) return;
        
        this.currentNote.title = document.getElementById('noteTitle').value;
        this.currentNote.content = document.getElementById('noteContent').value;
        this.currentNote.updatedAt = new Date();
        
        // Check if note already exists
        const existingIndex = this.notes.findIndex(note => note.id === this.currentNote.id);
        
        if (existingIndex !== -1) {
            // Update existing note
            this.notes[existingIndex] = this.currentNote;
        } else {
            // Add new note
            this.notes.unshift(this.currentNote);
        }
        
        this.saveToLocalStorage();
        this.renderNotes();
        this.updateStats();
        this.closeEditor();
    }
    
    deleteNote(noteId) {
        if (confirm('Are you sure you want to delete this note?')) {
            this.notes = this.notes.filter(note => note.id !== noteId);
            this.saveToLocalStorage();
            this.renderNotes();
            this.updateStats();
            this.closeEditor();
        }
    }
    
    toggleFavorite(noteId) {
        const note = this.notes.find(note => note.id === noteId);
        if (note) {
            note.favorite = !note.favorite;
            this.saveToLocalStorage();
            
            // Update UI
            const favoriteBtn = document.getElementById('favoriteBtn');
            favoriteBtn.innerHTML = note.favorite ? 
                '<i class="fas fa-star"></i>' : 
                '<i class="far fa-star"></i>';
                
            this.renderNotes();
        }
    }
    
    toggleArchive(noteId) {
        const note = this.notes.find(note => note.id === noteId);
        if (note) {
            note.archived = !note.archived;
            this.saveToLocalStorage();
            
            // Update UI
            const archiveBtn = document.getElementById('archiveBtn');
            archiveBtn.innerHTML = note.archived ? 
                '<i class="fas fa-box-open"></i>' : 
                '<i class="fas fa-archive"></i>';
                
            this.renderNotes();
            this.updateStats();
        }
    }
    
    toggleArchiveView() {
        const archiveViewBtn = document.getElementById('archiveViewBtn');
        const isViewingArchive = this.currentFilter === 'archived';
        
        if (isViewingArchive) {
            this.currentFilter = 'all';
            document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
            document.querySelector('.nav-item[data-filter="all"]').classList.add('active');
            document.getElementById('currentView').textContent = 'All Notes';
            archiveViewBtn.innerHTML = '<i class="fas fa-archive"></i> Archive';
        } else {
            this.currentFilter = 'archived';
            document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
            document.querySelector('.nav-item[data-filter="archived"]').classList.add('active');
            document.getElementById('currentView').textContent = 'Archived Notes';
            archiveViewBtn.innerHTML = '<i class="fas fa-home"></i> All Notes';
        }
        
        // Clear active tags when switching views
        this.activeTags = [];
        this.renderTags();
        this.renderNotes();
    }
    
    openNote(noteId) {
        this.currentNote = this.notes.find(note => note.id === noteId);
        if (this.currentNote) {
            this.openEditor();
        }
    }
    
    addTagToNote(tagInput) {
        if (!this.currentNote) return;
        
        const tagNames = tagInput.split(',').map(tag => tag.trim()).filter(tag => tag);
        
        tagNames.forEach(tagName => {
            // Check if tag exists in global tags
            let tag = this.tags.find(t => t.name.toLowerCase() === tagName.toLowerCase());
            
            // If not, create a new tag
            if (!tag) {
                tag = {
                    name: tagName,
                    color: this.getRandomColor()
                };
                this.tags.push(tag);
                this.saveTagsToLocalStorage();
                this.renderTags();
            }
            
            // Add to current note if not already added
            if (!this.currentNote.tags.some(t => t.name === tag.name)) {
                this.currentNote.tags.push(tag);
            }
        });
        
        this.renderCurrentTags();
    }
    
    removeTagFromNote(tagName) {
        if (!this.currentNote) return;
        
        this.currentNote.tags = this.currentNote.tags.filter(tag => tag.name !== tagName);
        this.renderCurrentTags();
    }
    
    renderCurrentTags() {
        const currentTagsContainer = document.getElementById('currentTags');
        currentTagsContainer.innerHTML = '';
        
        if (this.currentNote && this.currentNote.tags) {
            this.currentNote.tags.forEach(tag => {
                const tagElement = document.createElement('div');
                tagElement.className = 'tag';
                tagElement.style.backgroundColor = tag.color;
                tagElement.style.color = 'white';
                tagElement.innerHTML = `
                    ${tag.name}
                    <i class="fas fa-times" data-tag="${tag.name}"></i>
                `;
                currentTagsContainer.appendChild(tagElement);
                
                // Add event listener to remove tag
                tagElement.querySelector('i').addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.removeTagFromNote(tag.name);
                });
            });
        }
    }
    
    renderTags() {
        const tagsContainer = document.getElementById('tagsContainer');
        tagsContainer.innerHTML = '';
        
        this.tags.forEach(tag => {
            const tagElement = document.createElement('div');
            tagElement.className = `tag ${this.activeTags.includes(tag.name) ? 'active' : ''}`;
            tagElement.style.backgroundColor = tag.color;
            tagElement.style.color = 'white';
            tagElement.innerHTML = `
                ${tag.name}
                <i class="fas fa-times delete-tag" data-tag="${tag.name}"></i>
            `;
            
            // Click to filter
            tagElement.addEventListener('click', (e) => {
                if (!e.target.classList.contains('delete-tag')) {
                    this.toggleTagFilter(tag.name);
                }
            });
            
            // Delete tag functionality
            const deleteIcon = tagElement.querySelector('.delete-tag');
            deleteIcon.addEventListener('click', (e) => {
                e.stopPropagation();
                this.deleteTag(tag.name);
            });
            
            tagsContainer.appendChild(tagElement);
        });
    }
    
    deleteTag(tagName) {
        if (confirm(`Are you sure you want to delete the "${tagName}" tag? This will remove it from all notes.`)) {
            // Remove tag from global tags
            this.tags = this.tags.filter(tag => tag.name !== tagName);
            
            // Remove tag from all notes
            this.notes.forEach(note => {
                note.tags = note.tags.filter(tag => tag.name !== tagName);
            });
            
            // Remove from active tags if selected
            this.activeTags = this.activeTags.filter(tag => tag !== tagName);
            
            // Update current note if editing
            if (this.currentNote) {
                this.currentNote.tags = this.currentNote.tags.filter(tag => tag.name !== tagName);
                this.renderCurrentTags();
            }
            
            this.saveTagsToLocalStorage();
            this.saveToLocalStorage();
            this.renderTags();
            this.renderNotes();
        }
    }
    
    toggleTagFilter(tagName) {
        const index = this.activeTags.indexOf(tagName);
        if (index === -1) {
            // FIXED: When clicking a new tag, clear previous tags and only use this one
            this.activeTags = [tagName];
        } else {
            this.activeTags.splice(index, 1);
        }
        
        // Update tag visuals
        this.renderTags();
        this.renderNotes();
    }
    
    applyFont(font) {
        if (!this.currentNote) return;
        
        const noteContent = document.getElementById('noteContent');
        // Remove all font classes
        noteContent.classList.remove('font-inter', 'font-georgia', 'font-courier', 'font-arial');
        // Add the selected font class
        noteContent.classList.add(`font-${font}`);
        this.currentNote.font = font;
    }
    
    applyTextColor(color) {
        if (!this.currentNote) return;
        
        const noteContent = document.getElementById('noteContent');
        noteContent.style.color = color;
        this.currentNote.textColor = color;
    }
    
    applyBackground(background) {
        if (!this.currentNote) return;
        
        const noteContent = document.getElementById('noteContent');
        // Remove all background classes
        noteContent.classList.remove('default', 'gradient-blue', 'gradient-purple', 'gradient-sunset');
        // Add the selected background class
        noteContent.classList.add(background);
        this.currentNote.background = background;
    }
    
    toggleReminderSection() {
        const reminderSection = document.getElementById('reminderSection');
        reminderSection.classList.toggle('active');
    }
    
    setReminder() {
        if (!this.currentNote) return;
        
        const dateTimeInput = document.getElementById('reminderDateTime');
        const reminderDate = new Date(dateTimeInput.value);
        
        if (isNaN(reminderDate.getTime())) {
            alert('Please select a valid date and time');
            return;
        }
        
        this.currentNote.reminder = reminderDate.toISOString();
        
        // Update reminder info display
        document.getElementById('reminderInfo').textContent = 
            `Reminder set for: ${reminderDate.toLocaleString()}`;
        
        // Add to reminders array
        const existingReminderIndex = this.reminders.findIndex(r => r.noteId === this.currentNote.id);
        
        if (existingReminderIndex !== -1) {
            this.reminders[existingReminderIndex] = {
                noteId: this.currentNote.id,
                title: this.currentNote.title,
                reminderTime: reminderDate.getTime(),
                triggered: false
            };
        } else {
            this.reminders.push({
                noteId: this.currentNote.id,
                title: this.currentNote.title,
                reminderTime: reminderDate.getTime(),
                triggered: false
            });
        }
        
        this.saveRemindersToLocalStorage();
        this.toggleReminderSection();
    }
    
    checkReminders() {
        const now = Date.now();
        this.reminders.forEach(reminder => {
            if (!reminder.triggered && reminder.reminderTime <= now) {
                this.showReminder(reminder);
                reminder.triggered = true;
            }
        });
        
        // Remove old triggered reminders
        this.reminders = this.reminders.filter(reminder => 
            !reminder.triggered || reminder.reminderTime > now - 24 * 60 * 60 * 1000
        );
        
        this.saveRemindersToLocalStorage();
    }
    
    showReminder(reminder) {
        document.getElementById('reminderMessage').textContent = 
            `Reminder: ${reminder.title}`;
        document.getElementById('reminderModal').classList.add('active');
    }
    
    closeReminderModal() {
        document.getElementById('reminderModal').classList.remove('active');
    }
    
    startReminderChecker() {
        setInterval(() => {
            this.checkReminders();
        }, 60000); // Check every minute
    }
    
    downloadAsPDF() {
        if (!this.currentNote) return;
        
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        
        // Add title
        doc.setFontSize(20);
        doc.text(this.currentNote.title || 'Untitled Note', 20, 30);
        
        // Add content
        doc.setFontSize(12);
        const lines = doc.splitTextToSize(this.currentNote.content, 170);
        doc.text(lines, 20, 50);
        
        // Add metadata
        doc.setFontSize(10);
        doc.text(`Created: ${new Date(this.currentNote.createdAt).toLocaleDateString()}`, 20, 280);
        doc.text(`Tags: ${this.currentNote.tags.map(tag => tag.name).join(', ')}`, 20, 285);
        
        // Save the PDF
        doc.save(`${this.currentNote.title || 'note'}.pdf`);
    }
    
    toggleTheme() {
        const body = document.body;
        const themeToggle = document.getElementById('themeToggle');
        
        if (body.classList.contains('light-mode')) {
            body.classList.remove('light-mode');
            body.classList.add('dark-mode');
            themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
            localStorage.setItem('theme', 'dark');
        } else {
            body.classList.remove('dark-mode');
            body.classList.add('light-mode');
            themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
            localStorage.setItem('theme', 'light');
        }
    }
    
    openAddTagModal() {
        document.getElementById('addTagModal').classList.add('active');
        document.getElementById('newTagInput').value = '';
        document.getElementById('newTagInput').focus();
        
        // Set first color as active
        document.querySelectorAll('.color-option').forEach(opt => opt.classList.remove('active'));
        document.querySelector('.color-option').classList.add('active');
    }
    
    closeAddTagModal() {
        document.getElementById('addTagModal').classList.remove('active');
    }
    
    saveNewTag() {
        const tagName = document.getElementById('newTagInput').value.trim();
        const activeColor = document.querySelector('.color-option.active').dataset.color;
        
        if (!tagName) {
            alert('Please enter a tag name');
            return;
        }
        
        // Check if tag already exists
        if (this.tags.some(tag => tag.name.toLowerCase() === tagName.toLowerCase())) {
            alert('A tag with this name already exists');
            return;
        }
        
        const newTag = {
            name: tagName,
            color: activeColor
        };
        
        this.tags.push(newTag);
        this.saveTagsToLocalStorage();
        this.renderTags();
        this.closeAddTagModal();
    }
    
    renderNotes() {
        const notesGrid = document.getElementById('notesGrid');
        notesGrid.innerHTML = '';
        
        let filteredNotes = this.notes;
        
        // Apply navigation filter first
        switch (this.currentFilter) {
            case 'favorite':
                filteredNotes = filteredNotes.filter(note => note.favorite && !note.archived);
                break;
            case 'reminder':
                filteredNotes = filteredNotes.filter(note => note.reminder && !note.archived);
                break;
            case 'archived':
                filteredNotes = filteredNotes.filter(note => note.archived);
                break;
            default: // 'all'
                filteredNotes = filteredNotes.filter(note => !note.archived);
        }
        
        // Apply search filter
        if (this.searchQuery) {
            filteredNotes = filteredNotes.filter(note => 
                note.title.toLowerCase().includes(this.searchQuery) || 
                note.content.toLowerCase().includes(this.searchQuery)
            );
        }
        
        // Apply tag filter - FIXED: Only show notes that have the selected tag
        if (this.activeTags.length > 0) {
            filteredNotes = filteredNotes.filter(note => 
                this.activeTags.some(activeTag => 
                    note.tags.some(noteTag => noteTag.name === activeTag)
                )
            );
        }
        
        if (filteredNotes.length === 0) {
            notesGrid.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-sticky-note"></i>
                    <h3>No notes found</h3>
                    <p>${this.searchQuery || this.activeTags.length > 0 ? 'Try adjusting your search or filters' : 'Create your first note to get started'}</p>
                    ${this.activeTags.length > 0 ? '<button class="btn btn-primary" id="clearFiltersBtn" style="margin-top: 15px;">Clear All Filters</button>' : ''}
                </div>
            `;
            
            // Add clear filters button if needed
            if (this.activeTags.length > 0) {
                setTimeout(() => {
                    document.getElementById('clearFiltersBtn')?.addEventListener('click', () => {
                        this.activeTags = [];
                        this.renderTags();
                        this.renderNotes();
                    });
                }, 0);
            }
            return;
        }
        
        filteredNotes.forEach(note => {
            const noteElement = document.createElement('div');
            noteElement.className = `note-card ${note.reminder ? 'reminder-active' : ''} ${note.archived ? 'note-card-archived' : ''}`;
            noteElement.addEventListener('click', () => this.openNote(note.id));
            
            const formattedDate = new Date(note.updatedAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
            });
            
            noteElement.innerHTML = `
                <div class="note-card-header">
                    <div>
                        <div class="note-card-title">${note.title || 'Untitled Note'}</div>
                    </div>
                    <div class="note-card-favorite">
                        ${note.favorite ? '<i class="fas fa-star"></i>' : ''}
                        ${note.archived ? '<i class="fas fa-archive" style="margin-left: 5px;"></i>' : ''}
                    </div>
                </div>
                <div class="note-card-content">
                    ${note.content || 'No content'}
                </div>
                <div class="note-card-footer">
                    <div class="note-card-tags">
                        ${note.tags.map(tag => 
                            `<span class="note-tag" style="background-color: ${tag.color}">${tag.name}</span>`
                        ).join('')}
                    </div>
                    <div class="note-card-date">${formattedDate}</div>
                </div>
            `;
            
            notesGrid.appendChild(noteElement);
        });
    }
    
    updateStats() {
        document.getElementById('totalNotes').textContent = this.notes.filter(note => !note.archived).length;
        document.getElementById('reminderCount').textContent = this.notes.filter(note => note.reminder && !note.archived).length;
    }
    
    getRandomColor() {
        const colors = ['#6c5ce7', '#fd79a8', '#00b894', '#fdcb6e', '#0984e3', '#e17055', '#74b9ff'];
        return colors[Math.floor(Math.random() * colors.length)];
    }
    
    saveToLocalStorage() {
        localStorage.setItem('notes', JSON.stringify(this.notes));
    }
    
    saveTagsToLocalStorage() {
        localStorage.setItem('tags', JSON.stringify(this.tags));
    }
    
    saveRemindersToLocalStorage() {
        localStorage.setItem('reminders', JSON.stringify(this.reminders));
    }
}

// Load saved theme and initialize app
document.addEventListener('DOMContentLoaded', () => {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.body.classList.add(savedTheme + '-mode');
    
    const themeToggle = document.getElementById('themeToggle');
    if (savedTheme === 'dark') {
        themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
    }
    
    new NotionProApp();
});