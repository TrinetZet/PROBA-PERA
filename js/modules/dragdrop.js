/* ============================================
   Process Mentor PRO — Drag & Drop Module
   ============================================ */

const DragDrop = {
    /** Currently dragged item ID */
    dragItemId: null,
    
    /** Source parent ID (null if root) */
    dragSourceParentId: null,

    /** Handle drag start */
    handleDragStart(event, itemId) {
        this.dragItemId = itemId;
        
        // Find source parent
        const pos = State.findItemPosition(itemId);
        if (pos) {
            this.dragSourceParentId = pos.parent === State.structure ? null : this._getParentId(pos.parent);
        }
        
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', itemId.toString());
        
        // Add dragging class
        setTimeout(() => {
            const element = event.target.closest('.step-item, .group-container');
            if (element) element.classList.add('dragging');
        }, 0);
    },

    /** Handle drag end */
    handleDragEnd(event, itemId) {
        this.dragItemId = null;
        this.dragSourceParentId = null;
        
        // Remove dragging class
        const element = event.target.closest('.step-item, .group-container');
        if (element) element.classList.remove('dragging');
        
        // Remove all drag-over classes
        document.querySelectorAll('.drop-zone.drag-over').forEach(el => {
            el.classList.remove('drag-over');
        });
    },

    /** Handle drag over */
    handleDragOver(event) {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
    },

    /** Handle drag enter */
    handleDragEnter(event) {
        event.preventDefault();
        const dropZone = event.target.closest('.drop-zone');
        if (dropZone) {
            dropZone.classList.add('drag-over');
        }
    },

    /** Handle drag leave */
    handleDragLeave(event) {
        const dropZone = event.target.closest('.drop-zone');
        if (dropZone && !dropZone.contains(event.relatedTarget)) {
            dropZone.classList.remove('drag-over');
        }
    },

    /** Handle drop on root level */
    handleDropOnRoot(event, index) {
        event.preventDefault();
        this._clearDragOver();
        
        const itemId = this.dragItemId;
        if (!itemId) return;
        
        const item = State.findAndRemoveItem(itemId);
        if (!item) return;
        
        State.structure.splice(index, 0, item);
        State.cleanupSingleItemGroups();
        State.save();
        UI.renderStructure();
        UI.toast('Элемент перемещен', 'success');
    },

    /** Handle drop on group child */
    handleDropOnGroupChild(event, groupId, index) {
        event.preventDefault();
        this._clearDragOver();
        
        const itemId = this.dragItemId;
        if (!itemId) return;
        
        // Find the group
        const findGroup = (arr) => {
            for (let item of arr) {
                if (item.id === groupId && item.type === 'group') return item;
                if (item.children) {
                    const found = findGroup(item.children);
                    if (found) return found;
                }
            }
            return null;
        };
        
        const group = findGroup(State.structure);
        if (!group) return;
        
        const item = State.findAndRemoveItem(itemId);
        if (!item) return;
        
        group.children.splice(index, 0, item);
        State.cleanupSingleItemGroups();
        State.save();
        UI.renderStructure();
        UI.toast('Элемент перемещен в группу', 'success');
    },

    /** Clear all drag-over classes */
    _clearDragOver() {
        document.querySelectorAll('.drop-zone.drag-over').forEach(el => {
            el.classList.remove('drag-over');
        });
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
    }
};

window.DragDrop = DragDrop;
