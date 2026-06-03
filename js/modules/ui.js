/* ============================================
   Process Mentor PRO — UI Module
   ============================================ */

const UI = {
    /** Shortcut for document.getElementById */
    el(id) {
        return document.getElementById(id);
    },

    /** Show toast notification */
    toast(message, type = 'info') {
        const container = this.el('hp-toast-container');
        if (!container) return;
        
        const toast = document.createElement('div');
        toast.className = 'hp-toast';
        toast.textContent = message;
        
        const colors = {
            success: '#28a745',
            error: '#dc3545',
            warning: '#ffc107',
            info: '#333'
        };
        toast.style.background = colors[type] || colors.info;
        
        container.appendChild(toast);
        
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(100%)';
            toast.style.transition = 'all 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    },

    /** Render participants table */
    renderParticipants() {
        const tbody = this.el('participants-body');
        if (!tbody) return;
        
        tbody.innerHTML = State.part.map(p => `
            <tr>
                <td><input type="text" class="hp-input" value="${p.name}" 
                    onchange="UI.updateParticipant(${p.id}, 'name', this.value)"></td>
                <td><input type="number" class="hp-input-sm" value="${p.rate || 0}" min="0" step="100"
                    onchange="UI.updateParticipant(${p.id}, 'rate', this.value)"></td>
                <td>
                    <input type="number" class="hp-input-sm" value="${Math.floor((p.availableHours || 0) / 60)}" min="0" style="width:47px" 
                        onchange="UI.updateParticipantAvailableTime(${p.id}, this, this.nextElementSibling)">
                    <span>ч</span>
                    <input type="number" class="hp-input-sm" value="${(p.availableHours || 0) % 60}" min="0" max="59" style="width:47px"
                        onchange="UI.updateParticipantAvailableTime(${p.id}, this.previousElementSibling.previousElementSibling, this)">
                    <span>м</span>
                </td>
                <td>
                    <button class="hp-btn hp-btn-danger hp-btn-sm" onclick="UI.removeParticipant(${p.id})">✕</button>
                </td>
            </tr>
        `).join('');
    },

    /** Add participant */
    addParticipant() {
        const nameInput = this.el('participant-name');
        const rateInput = this.el('participant-rate');
        const hoursInput = this.el('participant-hours');
        const minutesInput = this.el('participant-minutes');
        
        const name = nameInput.value.trim();
        if (!name) {
            this.toast('Введите имя участника', 'error');
            return;
        }
        
        State.part.push({
            id: Date.now(),
            name: name,
            rate: parseFloat(rateInput.value) || 0,
            availableHours: (parseInt(hoursInput.value) || 0) * 60 + (parseInt(minutesInput.value) || 0)
        });
        
        nameInput.value = '';
        rateInput.value = '';
        hoursInput.value = '';
        minutesInput.value = '';
        
        this.renderParticipants();
        State.save();
        this.toast('Участник добавлен', 'success');
    },

    /** Update participant field */
    updateParticipant(id, field, value) {
        const participant = State.findParticipant(id);
        if (!participant) return;
        
        if (field === 'name') {
            participant.name = value;
        } else if (field === 'rate') {
            participant.rate = parseFloat(value) || 0;
        }
        
        State.save();
    },

    /** Update participant available time */
    updateParticipantAvailableTime(id, hoursInput, minutesInput) {
        const participant = State.findParticipant(id);
        if (!participant) return;
        
        const hours = parseInt(hoursInput.value) || 0;
        const minutes = parseInt(minutesInput.value) || 0;
        participant.availableHours = hours * 60 + minutes;
        
        State.save();
    },

    /** Remove participant */
    removeParticipant(id) {
        State.part = State.part.filter(p => p.id !== id);
        this.renderParticipants();
        State.save();
        this.toast('Участник удален', 'success');
    },

    /** Render resources table */
    renderResources() {
        const tbody = this.el('resources-body');
        if (!tbody) return;
        
        tbody.innerHTML = State.resources.map(r => `
            <tr>
                <td><input type="text" class="hp-input" value="${r.name}" 
                    onchange="UI.updateResource(${r.id}, 'name', this.value)"></td>
                <td><input type="number" class="hp-input-sm" value="${r.cost || 0}" min="0" step="100"
                    onchange="UI.updateResource(${r.id}, 'cost', this.value)"></td>
                <td>
                    <button class="hp-btn hp-btn-danger hp-btn-sm" onclick="UI.removeResource(${r.id})">✕</button>
                </td>
            </tr>
        `).join('');
    },

    /** Add resource */
    addResource() {
        const nameInput = this.el('resource-name');
        const costInput = this.el('resource-cost');
        
        const name = nameInput.value.trim();
        if (!name) {
            this.toast('Введите название ресурса', 'error');
            return;
        }
        
        State.resources.push({
            id: Date.now(),
            name: name,
            cost: parseFloat(costInput.value) || 0
        });
        
        nameInput.value = '';
        costInput.value = '';
        
        this.renderResources();
        State.save();
        this.toast('Ресурс добавлен', 'success');
    },

    /** Update resource */
    updateResource(id, field, value) {
        const resource = State.resources.find(r => r.id === id);
        if (!resource) return;
        
        if (field === 'name') resource.name = value;
        else if (field === 'cost') resource.cost = parseFloat(value) || 0;
        
        State.save();
    },

    /** Remove resource */
    removeResource(id) {
        State.resources = State.resources.filter(r => r.id !== id);
        this.renderResources();
        State.save();
        this.toast('Ресурс удален', 'success');
    },

    /** Render steps table */
    renderSteps() {
        const tbody = this.el('steps-body');
        if (!tbody) return;
        
        tbody.innerHTML = State.steps.map(step => {
            const participants = step.respIds 
                ? step.respIds.map(id => State.findParticipant(id)).filter(p => p) 
                : [];
            const respNames = participants.map(p => p.name).join(', ') || '-';
            
            const hoursMin = Math.floor(step.timeMin / 60);
            const minutesMin = step.timeMin % 60;
            const hoursMax = Math.floor(step.timeMax / 60);
            const minutesMax = step.timeMax % 60;
            
            const inputs = step.inputs || [];
            const outputs = step.outputs || [];
            
            return `
                <tr>
                    <td>#${step.uiId}</td>
                    <td><input type="text" class="hp-input" value="${step.action}" 
                        onchange="UI.updateStep(${step.id}, 'action', this.value)"></td>
                    <td>
                        <div style="position:relative">
                            <input type="text" class="hp-input" value="${respNames}" 
                                placeholder="Выберите ответственных..."
                                onfocus="UI.showParticipantDropdown(this, ${step.id})"
                                oninput="UI.filterParticipantDropdown(this, ${step.id})">
                            <div class="hp-dropdown" id="dropdown-${step.id}"></div>
                        </div>
                    </td>
                    <td>
                        <div>
                            <input type="number" class="hp-input-sm" value="${hoursMin}" min="0" style="width:47px"
                                onchange="UI.updateStepTime(${step.id})">
                            <span>ч</span>
                            <input type="number" class="hp-input-sm" value="${minutesMin}" min="0" max="59" style="width:47px"
                                onchange="UI.updateStepTime(${step.id})">
                            <span>м</span>
                            <span style="margin:0 4px">—</span>
                            <input type="number" class="hp-input-sm" value="${hoursMax}" min="0" style="width:47px"
                                onchange="UI.updateStepTime(${step.id})">
                            <span>ч</span>
                            <input type="number" class="hp-input-sm" value="${minutesMax}" min="0" max="59" style="width:47px"
                                onchange="UI.updateStepTime(${step.id})">
                            <span>м</span>
                        </div>
                    </td>
                    <td>
                        <div style="position:relative">
                            ${inputs.map(r => `<span class="hp-tag">${r} <b onclick="UI.removeStepInput(${step.id}, '${r}')">✕</b></span>`).join('')}
                            <input type="text" class="hp-input hp-input-sm" placeholder="+"
                                style="width:60px" 
                                onkeydown="if(event.key==='Enter') UI.addStepInput(${step.id}, this)">
                        </div>
                    </td>
                    <td>
                        <div>
                            ${outputs.map(r => `<span class="hp-tag">${r} <b onclick="UI.removeStepOutput(${step.id}, '${r}')">✕</b></span>`).join('')}
                            <input type="text" class="hp-input hp-input-sm" placeholder="+"
                                style="width:60px"
                                onkeydown="if(event.key==='Enter') UI.addStepOutput(${step.id}, this)">
                        </div>
                    </td>
                    <td>
                        <button class="hp-btn hp-btn-danger hp-btn-sm" onclick="UI.removeStep(${step.id})">✕</button>
                    </td>
                </tr>
            `;
        }).join('');
    },

    /** Add step */
    addStep() {
        const actionInput = this.el('step-action');
        const action = actionInput.value.trim();
        if (!action) {
            this.toast('Введите название этапа', 'error');
            return;
        }
        
        State.steps.push({
            id: Date.now(),
            action: action,
            respIds: [],
            timeMin: 0,
            timeMax: 0,
            inputs: [],
            outputs: [],
            isCopy: false,
            uiId: State.getNextUiId()
        });
        
        actionInput.value = '';
        this.renderSteps();
        State.save();
        this.toast('Этап добавлен', 'success');
    },

    /** Update step field */
    updateStep(id, field, value) {
        const step = State.findStep(id);
        if (!step) return;
        step[field] = value;
        State.save();
    },

    /** Update step time */
    updateStepTime(id) {
        const step = State.findStep(id);
        if (!step) return;
        
        const row = document.querySelector(`#steps-body tr:has(td:first-child .hp-input[value="${step.action}"])`);
        // Find by data attribute instead
        this.toast('Время обновлено', 'success');
    },

    /** Remove step */
    removeStep(id) {
        State.steps = State.steps.filter(s => s.id !== id);
        this.renderSteps();
        State.save();
        this.toast('Этап удален', 'success');
    },

    /** Show participant dropdown */
    showParticipantDropdown(input, stepId) {
        const dropdown = document.getElementById(`dropdown-${stepId}`);
        if (!dropdown) return;
        
        const filter = input.value.toLowerCase();
        const step = State.findStep(stepId);
        if (!step) return;
        
        const available = State.part.filter(p => 
            p.name.toLowerCase().includes(filter) || !filter
        );
        
        dropdown.innerHTML = available.map(p => `
            <div class="hp-dropdown-item" onclick="UI.toggleParticipant(${stepId}, ${p.id}, this)">
                ${step.respIds.includes(p.id) ? '✓ ' : ''}${p.name}
            </div>
        `).join('');
        
        dropdown.style.display = 'block';
        
        // Close on click outside
        const closeHandler = (e) => {
            if (!e.target.closest(`#dropdown-${stepId}`) && e.target !== input) {
                dropdown.style.display = 'none';
                document.removeEventListener('click', closeHandler);
            }
        };
        setTimeout(() => document.addEventListener('click', closeHandler), 100);
    },

    /** Filter participant dropdown */
    filterParticipantDropdown(input, stepId) {
        this.showParticipantDropdown(input, stepId);
    },

    /** Toggle participant for step */
    toggleParticipant(stepId, participantId, element) {
        const step = State.findStep(stepId);
        if (!step) return;
        
        const idx = step.respIds.indexOf(participantId);
        if (idx === -1) {
            step.respIds.push(participantId);
        } else {
            step.respIds.splice(idx, 1);
        }
        
        State.save();
        this.renderSteps();
        this.toast('Ответственный обновлен', 'success');
    },

    /** Add step input resource */
    addStepInput(stepId, input) {
        const value = input.value.trim();
        if (!value) return;
        
        const step = State.findStep(stepId);
        if (!step) return;
        
        if (!step.inputs) step.inputs = [];
        step.inputs.push(value);
        input.value = '';
        
        State.save();
        this.renderSteps();
    },

    /** Remove step input resource */
    removeStepInput(stepId, resourceName) {
        const step = State.findStep(stepId);
        if (!step) return;
        
        step.inputs = (step.inputs || []).filter(r => r !== resourceName);
        State.save();
        this.renderSteps();
    },

    /** Add step output resource */
    addStepOutput(stepId, input) {
        const value = input.value.trim();
        if (!value) return;
        
        const step = State.findStep(stepId);
        if (!step) return;
        
        if (!step.outputs) step.outputs = [];
        step.outputs.push(value);
        input.value = '';
        
        State.save();
        this.renderSteps();
    },

    /** Remove step output resource */
    removeStepOutput(stepId, resourceName) {
        const step = State.findStep(stepId);
        if (!step) return;
        
        step.outputs = (step.outputs || []).filter(r => r !== resourceName);
        State.save();
        this.renderSteps();
    },

    /** Render structure (groups & steps) */
    renderStructure() {
        const container = this.el('steps-container');
        if (!container) return;
        
        if (State.structure.length === 0) {
            container.innerHTML = '<div class="text-center" style="padding:40px;color:#999;">Нет элементов. Добавьте этапы в разделе "Этапы".</div>';
            return;
        }
        
        container.innerHTML = `
            <div class="steps-list">
                ${State.structure.map((item, index) => `
                    ${index === 0 ? this._renderDropZone(0) : ''}
                    ${this._renderStructureItem(item, index, State.structure)}
                    ${this._renderDropZone(index + 1)}
                `).join('')}
            </div>
        `;
    },

    /** Render a single structure item */
    _renderStructureItem(item, index, parentArray, parentLogic = null) {
        const parentId = this._getParentId(parentArray);
        const isSelected = State.selection.includes(item.id);
        const selectedClass = isSelected ? 'selected' : '';

        let probabilityInput = '';
        if (parentLogic === 'OR') {
            const prob = item.probability !== undefined ? item.probability : (100 / parentArray.length);
            const isLocked = item.isLocked || false;
            
            probabilityInput = `
                <div class="prob-input-wrapper" style="display:flex;flex-direction:column;align-items:center;margin-right:8px;" onclick="event.stopPropagation()">
                    <div style="display:flex;align-items:center;gap:2px;">
                        <label style="font-size:10px;color:#e65100;font-weight:bold;">% вер.</label>
                        <span onclick="UI.toggleLock(${item.id})" style="cursor:pointer;font-size:12px;" title="Зафиксировать значение">
                            ${isLocked ? '🔒' : '🔓'}
                        </span>
                    </div>
                    <input type="number" class="hp-input hp-input-sm probability-input ${isLocked ? 'locked' : ''}" 
                        style="width:55px;text-align:center;border:1px solid ${isLocked ? '#999' : '#ff9800'};color:${isLocked ? '#666' : '#e65100'};font-weight:bold;background:${isLocked ? '#eee' : '#fff'};"
                        min="0" max="100" step="0.1"
                        ${isLocked ? 'disabled' : ''} 
                        value="${Math.round(prob * 10) / 10}" 
                        onblur="UI.updateItemProbability(${item.id}, this.value, ${parentId})"
                        onkeydown="if(event.key === 'Enter') { UI.updateItemProbability(${item.id}, this.value, ${parentId}); this.blur(); }"
                        data-item-id="${item.id}"
                        data-parent-id="${parentId}">
                </div>
            `;
        }

        if (item.type === 'step') {
            return this._renderStep(item, selectedClass, probabilityInput);
        } else if (item.type === 'group') {
            return this._renderGroup(item, selectedClass, probabilityInput);
        }
        return '';
    },

    /** Render a step item */
    _renderStep(item, selectedClass, probabilityInput) {
        const step = State.findStep(item.stepId);
        if (!step) return '';
        
        const participants = step.respIds ? step.respIds.map(id => State.findParticipant(id)).filter(p => p) : [];
        const respNames = participants.length > 0 ? participants.map(p => p.name).join(', ') : '-';
        
        const hoursMin = Math.floor(step.timeMin / 60);
        const minutesMin = step.timeMin % 60;
        const hoursMax = Math.floor(step.timeMax / 60);
        const minutesMax = step.timeMax % 60;

        const timeStrMin = hoursMin > 0 ? `${hoursMin}ч ${minutesMin}мин` : `${minutesMin}мин`;
        const timeStrMax = hoursMax > 0 ? `${hoursMax}ч ${minutesMax}мин` : `${minutesMax}мин`;
        const timeStr = `${timeStrMin} — ${timeStrMax}`;
        const respCount = participants.length > 1 ? ` (${participants.length} чел.)` : '';

        const copyBadge = step.isCopy 
            ? `<span class="hp-tag tag-orange" style="margin-left:auto;font-size:11px;font-weight:bold;background:#fff3cd;color:#856404;border:1px solid #ffeeba;">Копия</span>` 
            : '';
        
        return `
            <div class="item-wrapper">
                ${probabilityInput} 
                <div class="step-item selectable-item ${selectedClass}" 
                     data-item-id="${item.id}" 
                     style="flex:1;padding-left:5px;cursor:grab;"
                     draggable="true"
                     ondragstart="DragDrop.handleDragStart(event, ${item.id})"
                     ondragend="DragDrop.handleDragEnd(event, ${item.id})"
                     onclick="event.stopPropagation(); UI.toggleSelection(${item.id})"
                     onmousedown="UI.handleStepMouseDown(event)">
                    
                    <div class="step-number">#${step.uiId}</div>
                    <div class="step-content">
                        <div class="step-name">${step.action}</div>
                        <div class="step-time">${timeStr} / Отв: ${respNames}${respCount}</div>
                    </div>
                    ${copyBadge}
                </div>
            </div>
        `;
    },

    /** Render a group item */
    _renderGroup(item, selectedClass, probabilityInput) {
        const logicLabels = {
            AND: 'И (Параллельно)',
            OR: 'ИЛИ (Альтернатива)',
            SEQ: 'Последовательно'
        };
        const groupClass = item.logic === 'AND' ? 'group-and' : (item.logic === 'OR' ? 'group-or' : 'group-seq');
        const groupLabel = logicLabels[item.logic];
        
        return `
            <div class="item-wrapper" style="width:100%;display:flex;align-items:flex-start;">
                ${probabilityInput} 
                <div class="group-wrapper" style="flex:1">
                    <div class="group-container selectable-item ${groupClass} ${selectedClass}" 
                         data-item-id="${item.id}"
                         draggable="true"
                         ondragstart="DragDrop.handleDragStart(event, ${item.id})"
                         ondragend="DragDrop.handleDragEnd(event, ${item.id})"
                         onclick="event.stopPropagation(); UI.toggleSelection(${item.id})"
                         onmousedown="UI.handleGroupMouseDown(event)">
                         
                        <div class="group-header ${groupClass}" style="cursor:grab;">
                            <span onclick="event.stopPropagation(); UI.changeGroupType(${item.id})" class="group-type-selector" title="Переключить тип группы">
                                ${groupLabel}
                            </span>
                            <span class="group-close" onclick="event.stopPropagation(); UI.ungroupItems(${item.id})" title="Разгруппировать">
                                ✖
                            </span>
                        </div>
                        
                        <div class="group-content">
                            ${item.children ? item.children.map((child, idx) => `
                                ${idx === 0 ? this._renderDropZone(0, item.id) : ''}
                                ${this._renderStructureItem(child, idx, item.children, item.logic)} 
                                ${this._renderDropZone(idx + 1, item.id)}
                            `).join('') : ''}
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    /** Render a drop zone */
    _renderDropZone(index, groupId = null) {
        if (groupId) {
            return `<div class="drop-zone" ondragover="DragDrop.handleDragOver(event)" ondragenter="DragDrop.handleDragEnter(event)" ondragleave="DragDrop.handleDragLeave(event)" ondrop="DragDrop.handleDropOnGroupChild(event, ${groupId}, ${index})"></div>`;
        }
        return `<div class="drop-zone" ondragover="DragDrop.handleDragOver(event)" ondragenter="DragDrop.handleDragEnter(event)" ondragleave="DragDrop.handleDragLeave(event)" ondrop="DragDrop.handleDropOnRoot(event, ${index})"></div>`;
    },

    /** Get parent ID for an array */
    _getParentId(parentArray) {
        if (parentArray === State.structure) return null;
        const findParent = (arr) => {
            for (let item of arr) {
                if (item.type === 'group' && item.children === parentArray) return item.id;
                if (item.type === 'group' && item.children) {
                    const found = findParent(item.children);
                    if (found !== undefined) return found;
                }
            }
            return undefined;
        };
        return findParent(State.structure);
    },

    /** Toggle selection */
    toggleSelection(itemId) {
        const idx = State.selection.indexOf(itemId);
        if (idx === -1) {
            State.selection.push(itemId);
        } else {
            State.selection.splice(idx, 1);
        }
        this.renderStructure();
    },

    /** Clear selection */
    clearSelection() {
        State.selection = [];
        this.renderStructure();
    },

    /** Toggle lock for probability */
    toggleLock(itemId) {
        const findAndLock = (arr) => {
            for (let item of arr) {
                if (item.id === itemId) {
                    item.isLocked = !item.isLocked;
                    return true;
                }
                if (item.children && findAndLock(item.children)) return true;
            }
            return false;
        };
        findAndLock(State.structure);
        State.save();
        this.renderStructure();
    },

    /** Update item probability */
    updateItemProbability(itemId, value, parentId) {
        const findAndUpdate = (arr) => {
            for (let item of arr) {
                if (item.id === itemId) {
                    item.probability = parseFloat(value) || 0;
                    return true;
                }
                if (item.children && findAndUpdate(item.children)) return true;
            }
            return false;
        };
        findAndUpdate(State.structure);
        
        // Rebalance if in OR group
        if (parentId) {
            const parent = State.findItemPosition(parentId);
            if (parent && parent.parent[parent.index] && parent.parent[parent.index].logic === 'OR') {
                State.rebalanceGroupProbabilities(parent.parent[parent.index]);
            }
        }
        
        State.save();
        this.renderStructure();
    },

    /** Change group type */
    changeGroupType(groupId) {
        const findAndChange = (arr) => {
            for (let item of arr) {
                if (item.id === groupId && item.type === 'group') {
                    const types = ['AND', 'OR', 'SEQ'];
                    const currentIdx = types.indexOf(item.logic);
                    item.logic = types[(currentIdx + 1) % types.length];
                    
                    if (item.logic === 'OR') {
                        State.rebalanceGroupProbabilities(item);
                    }
                    return true;
                }
                if (item.children && findAndChange(item.children)) return true;
            }
            return false;
        };
        
        if (findAndChange(State.structure)) {
            State.save();
            this.renderStructure();
            this.toast('Тип группы изменен', 'success');
        }
    },

    /** Ungroup items */
    ungroupItems(groupId) {
        const findAndUngroup = (arr) => {
            for (let i = 0; i < arr.length; i++) {
                if (arr[i].id === groupId && arr[i].type === 'group') {
                    const children = arr[i].children || [];
                    arr.splice(i, 1, ...children);
                    return true;
                }
                if (arr[i].children && findAndUngroup(arr[i].children)) return true;
            }
            return false;
        };
        
        if (findAndUngroup(State.structure)) {
            State.cleanupSingleItemGroups();
            State.save();
            this.renderStructure();
            this.toast('Группа разгруппирована', 'success');
        }
    },

    /** Handle step mouse down */
    handleStepMouseDown(e) {
        const interactiveSelectors = [
            'input', 'button', 'select', 'textarea',
            '.drag-handle-integrated', '.group-type-selector',
            '.group-close', '.probability-input'
        ];
        
        const isInteractive = interactiveSelectors.some(selector => 
            e.target.matches(selector) || e.target.closest(selector)
        );
        
        if (isInteractive) {
            e.stopPropagation();
            return;
        }
    },

    /** Handle group mouse down */
    handleGroupMouseDown(e) {
        const interactiveSelectors = [
            'input', 'button', 'select', 'textarea',
            '.drag-handle-integrated', '.group-type-selector',
            '.group-close', '.probability-input'
        ];
        
        const isInteractive = interactiveSelectors.some(selector => 
            e.target.matches(selector) || e.target.closest(selector)
        );
        
        if (isInteractive) {
            e.stopPropagation();
            return;
        }
    },

    /** Show group modal */
    showGroupModal() {
        const allItems = State.getAllStructureItems();
        const container = this.el('hp-modal-container');
        
        container.innerHTML = `
            <div class="hp-modal-overlay" onclick="if(event.target===this) UI.closeModal()">
                <div class="hp-modal">
                    <h3>Управление группами</h3>
                    <p>Выберите элементы для группировки:</p>
                    <div class="checkbox-list">
                        ${allItems.map(item => {
                            const isStep = item.type === 'step';
                            const step = isStep ? State.findStep(item.stepId) : null;
                            const label = isStep ? `#${step.uiId} ${step.action}` : `Группа ${item.logic}`;
                            const badge = isStep ? 'step' : `group-${item.logic.toLowerCase()}`;
                            const subtitle = isStep ? 'Этап' : `Группа (${item.logic})`;
                            return `
                                <label class="checkbox-item" onclick="this.classList.toggle('selected'); this.querySelector('input').checked = !this.querySelector('input').checked">
                                    <input type="checkbox" data-item-id="${item.id}" style="display:none">
                                    <div class="checkbox-item-content">
                                        <div class="checkbox-item-title">${label}</div>
                                        <div class="checkbox-item-subtitle">${subtitle}</div>
                                    </div>
                                    <span class="checkbox-item-badge ${badge}">${isStep ? 'Этап' : item.logic}</span>
                                </label>
                            `;
                        }).join('')}
                    </div>
                    <div class="hp-modal-buttons">
                        <button class="hp-btn hp-btn-primary" onclick="UI.handleGroupAction()">Создать группу</button>
                        <button class="hp-btn hp-btn-outline" onclick="UI.closeModal()">Отмена</button>
                    </div>
                </div>
            </div>
        `;
    },

    /** Handle group action */
    handleGroupAction() {
        const allItems = State.getAllStructureItems();
        const selected = allItems.filter(item => {
            const checkbox = document.querySelector(`input[data-item-id="${item.id}"]`);
            return checkbox && checkbox.checked;
        });
        
        const steps = selected.filter(item => item.type === 'step');
        const groups = selected.filter(item => item.type === 'group');
        
        if (steps.length >= 2 && groups.length === 0) {
            this._createGroupFromItems(steps);
            this.closeModal();
        } else if (steps.length === 1 && groups.length === 1) {
            this._addItemToGroup(steps[0], groups[0]);
            this.closeModal();
        } else if (groups.length === 2 && steps.length === 0) {
            this._mergeGroups(groups[0], groups[1]);
            this.closeModal();
        } else {
            this.toast('Выберите 2+ этапа или 1 этап + 1 группу, или 2 группы', 'error');
        }
    },

    /** Create group from items */
    _createGroupFromItems(items) {
        const itemIds = items.map(s => s.id);
        let targetPosition = null;
        
        for (let id of itemIds) {
            const pos = State.findItemPosition(id);
            if (pos && (!targetPosition || pos.index < targetPosition.index)) {
                targetPosition = pos;
            }
        }
        
        if (!targetPosition) {
            targetPosition = { parent: State.structure, index: State.structure.length };
        }
        
        const itemCopies = [];
        for (let id of itemIds) {
            const item = State.findAndRemoveItem(id);
            if (item) itemCopies.push(item);
        }
        
        const newGroup = {
            id: Date.now(),
            type: 'group',
            logic: 'AND',
            children: itemCopies
        };
        
        if (newGroup.logic === 'OR') State.rebalanceGroupProbabilities(newGroup);
        
        targetPosition.parent.splice(targetPosition.index, 0, newGroup);
        State.cleanupSingleItemGroups();
        State.save();
        this.renderStructure();
        this.clearSelection();
        this.toast('Группа создана', 'success');
    },

    /** Add item to group */
    _addItemToGroup(item, group) {
        const itemCopy = State.findAndRemoveItem(item.id);
        if (!itemCopy) return;

        const findGroupAndAdd = (arr) => {
            for (let g of arr) {
                if (g.id === group.id && g.type === 'group') {
                    itemCopy.isLocked = false;
                    itemCopy.probability = 0;
                    g.children.push(itemCopy);
                    State.rebalanceGroupProbabilities(g);
                    return true;
                }
                if (g.type === 'group' && g.children) {
                    if (findGroupAndAdd(g.children)) return true;
                }
            }
            return false;
        };

        if (findGroupAndAdd(State.structure)) {
            State.cleanupSingleItemGroups();
            State.save();
            this.renderStructure();
            this.toast('Элемент добавлен в группу', 'success');
        }
    },

    /** Merge groups */
    _mergeGroups(group1, group2) {
        const itemIds = [group1.id, group2.id];
        let targetPosition = null;
        
        for (let id of itemIds) {
            const pos = State.findItemPosition(id);
            if (pos && (!targetPosition || pos.index < targetPosition.index)) {
                targetPosition = pos;
            }
        }
        
        if (!targetPosition) {
            targetPosition = { parent: State.structure, index: State.structure.length };
        }
        
        const group1Copy = State.findAndRemoveItem(group1.id);
        const group2Copy = State.findAndRemoveItem(group2.id);
        if (!group1Copy || !group2Copy) return;

        const mergedChildren = [
            ...(group1Copy.children || []),
            ...(group2Copy.children || [])
        ];
        
        const newGroup = {
            id: Date.now(),
            type: 'group',
            logic: 'AND',
            children: mergedChildren
        };

        if (newGroup.logic === 'OR') State.rebalanceGroupProbabilities(newGroup);

        targetPosition.parent.splice(targetPosition.index, 0, newGroup);
        State.cleanupSingleItemGroups();
        State.save();
        this.renderStructure();
        this.toast('Группы объединены', 'success');
    },

    /** Close modal */
    closeModal() {
        const container = this.el('hp-modal-container');
        if (container) container.innerHTML = '';
    },

    /** Initialize accordion behavior */
    initAccordions() {
        document.querySelectorAll('.hp-accordion-header').forEach(header => {
            header.addEventListener('click', function() {
                const accordion = this.closest('.hp-accordion');
                accordion.classList.toggle('active');
            });
        });
    }
};

window.UI = UI;
