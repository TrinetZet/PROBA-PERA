/* ============================================
   Process Mentor PRO — State Module
   ============================================ */

const State = {
    /** @type {Array<{id: number, name: string, rate: number, availableHours: number}>} */
    part: [],
    
    /** @type {Array<{id: number, action: string, respIds: number[], timeMin: number, timeMax: number, inputs: string[], outputs: string[], isCopy: boolean, uiId: number}>} */
    steps: [],
    
    /** @type {Array<{id: number, name: string, cost: number}>} */
    resources: [],
    
    /** @type {Array} */
    structure: [],
    
    /** @type {number[]} */
    selection: [],
    
    /** @type {number} */
    nextUiId: 1,
    
    /** @type {boolean} */
    isDirty: false,

    /** Save state to localStorage */
    save() {
        try {
            const data = {
                part: this.part,
                steps: this.steps,
                resources: this.resources,
                structure: this.structure,
                nextUiId: this.nextUiId
            };
            localStorage.setItem('pmProState', JSON.stringify(data));
            this.isDirty = false;
        } catch (e) {
            console.error('Save error:', e);
        }
    },

    /** Load state from localStorage */
    load() {
        try {
            const raw = localStorage.getItem('pmProState');
            if (raw) {
                const data = JSON.parse(raw);
                this.part = data.part || [];
                this.steps = data.steps || [];
                this.resources = data.resources || [];
                this.structure = data.structure || [];
                this.nextUiId = data.nextUiId || 1;
                this.isDirty = false;
                return true;
            }
        } catch (e) {
            console.error('Load error:', e);
        }
        return false;
    },

    /** Reset all data */
    reset() {
        this.part = [];
        this.steps = [];
        this.resources = [];
        this.structure = [];
        this.selection = [];
        this.nextUiId = 1;
        this.isDirty = false;
        localStorage.removeItem('pmProState');
    },

    /** Export state as JSON string */
    exportJSON() {
        return JSON.stringify({
            part: this.part,
            steps: this.steps,
            resources: this.resources,
            structure: this.structure,
            nextUiId: this.nextUiId
        }, null, 2);
    },

    /** Import state from JSON string */
    importJSON(jsonStr) {
        try {
            const data = JSON.parse(jsonStr);
            this.part = data.part || [];
            this.steps = data.steps || [];
            this.resources = data.resources || [];
            this.structure = data.structure || [];
            this.nextUiId = data.nextUiId || 1;
            this.isDirty = false;
            return true;
        } catch (e) {
            console.error('Import error:', e);
            return false;
        }
    },

    /** Get next UI ID for steps */
    getNextUiId() {
        return this.nextUiId++;
    },

    /** Find a step by ID */
    findStep(id) {
        return this.steps.find(s => s.id === id);
    },

    /** Find a participant by ID */
    findParticipant(id) {
        return this.part.find(p => p.id === id);
    },

    /** Find a resource by name */
    findResource(name) {
        return this.resources.find(r => r.name === name);
    },

    /** Get all structure items recursively */
    getAllStructureItems() {
        const items = [];
        const traverse = (arr) => {
            arr.forEach(item => {
                items.push(item);
                if (item.type === 'group' && item.children) {
                    traverse(item.children);
                }
            });
        };
        traverse(this.structure);
        return items;
    },

    /** Find item position in structure */
    findItemPosition(itemId) {
        const find = (arr, parent) => {
            for (let i = 0; i < arr.length; i++) {
                if (arr[i].id === itemId) {
                    return { parent: arr, index: i };
                }
                if (arr[i].type === 'group' && arr[i].children) {
                    const found = find(arr[i].children, arr[i]);
                    if (found) return found;
                }
            }
            return null;
        };
        return find(this.structure, null);
    },

    /** Find and remove item from structure */
    findAndRemoveItem(itemId, arr = null) {
        const target = arr || this.structure;
        for (let i = 0; i < target.length; i++) {
            if (target[i].id === itemId) {
                const item = target[i];
                target.splice(i, 1);
                return item;
            }
            if (target[i].type === 'group' && target[i].children) {
                const found = this.findAndRemoveItem(itemId, target[i].children);
                if (found) return found;
            }
        }
        return null;
    },

    /** Check if item is descendant of another */
    isDescendant(parent, childId) {
        if (!parent.children) return false;
        for (let child of parent.children) {
            if (child.id === childId) return true;
            if (child.type === 'group' && this.isDescendant(child, childId)) return true;
        }
        return false;
    },

    /** Cleanup single-item groups */
    cleanupSingleItemGroups(arr = null) {
        const target = arr || this.structure;
        for (let i = target.length - 1; i >= 0; i--) {
            if (target[i].type === 'group' && target[i].children) {
                this.cleanupSingleItemGroups(target[i].children);
                if (target[i].children.length === 1) {
                    const child = target[i].children[0];
                    target.splice(i, 1, child);
                } else if (target[i].children.length === 0) {
                    target.splice(i, 1);
                }
            }
        }
    },

    /** Rebalance probabilities in OR groups */
    rebalanceGroupProbabilities(group) {
        if (group.logic !== 'OR' || !group.children) return;
        const unlocked = group.children.filter(c => !c.isLocked);
        const locked = group.children.filter(c => c.isLocked);
        
        if (unlocked.length === 0) return;
        
        const lockedSum = locked.reduce((sum, c) => sum + (c.probability || 0), 0);
        const remaining = 100 - lockedSum;
        const each = remaining / unlocked.length;
        
        unlocked.forEach(c => {
            c.probability = Math.round(each * 10) / 10;
        });
    }
};

// Make globally available
window.State = State;
