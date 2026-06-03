/* ============================================
   Process Mentor PRO — Main Application
   ============================================ */

const App = {
    /** Initialize the application */
    init() {
        // Load state
        State.load();
        
        // Render all sections
        UI.renderParticipants();
        UI.renderResources();
        UI.renderSteps();
        UI.renderStructure();
        
        // Initialize accordions
        UI.initAccordions();
        
        // Auto-save on page unload
        window.addEventListener('beforeunload', () => {
            State.save();
        });
        
        console.log('Process Mentor PRO initialized');
    },

    /** Calculate and display results */
    calculateResults() {
        if (State.structure.length === 0) {
            UI.toast('Добавьте этапы и настройте структуру', 'error');
            return;
        }

        const results = Calculations.calculateResults();
        if (!results) return;

        const { time, cost, manHours, participantStats, formatHoursAndMinutes } = results;

        // Display summary
        const summaryEl = document.getElementById('results-summary');
        if (summaryEl) {
            summaryEl.innerHTML = `
                <div class="hp-card">
                    <div class="hp-card-header">
                        <div class="hp-card-title">📊 Сводка по процессу</div>
                    </div>
                    <table class="hp-table">
                        <thead>
                            <tr>
                                <th>Показатель</th>
                                <th>Мин.</th>
                                <th>Прогноз</th>
                                <th>Макс.</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td><strong>⏱ Время</strong></td>
                                <td>${formatHoursAndMinutes(time.min)}</td>
                                <td>${formatHoursAndMinutes(time.avg)}</td>
                                <td>${formatHoursAndMinutes(time.max)}</td>
                            </tr>
                            <tr>
                                <td><strong>💰 Стоимость</strong></td>
                                <td>${cost.min.toLocaleString()} ₽</td>
                                <td>${cost.avg.toLocaleString()} ₽</td>
                                <td>${cost.max.toLocaleString()} ₽</td>
                            </tr>
                            <tr>
                                <td><strong>👥 Человеко-часы</strong></td>
                                <td>${manHours.min.toFixed(1)} ч</td>
                                <td>${manHours.avg.toFixed(1)} ч</td>
                                <td>${manHours.max.toFixed(1)} ч</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            `;
        }

        // Display participant breakdown
        const participantEl = document.getElementById('results-participants');
        if (participantEl && Object.keys(participantStats).length > 0) {
            participantEl.innerHTML = `
                <div class="hp-card">
                    <div class="hp-card-header">
                        <div class="hp-card-title">👤 Загрузка участников</div>
                    </div>
                    <table class="hp-table">
                        <thead>
                            <tr>
                                <th>Участник</th>
                                <th>Ставка</th>
                                <th>Мин. время</th>
                                <th>Сред. время</th>
                                <th>Макс. время</th>
                                <th>Мин. стоим.</th>
                                <th>Сред. стоим.</th>
                                <th>Макс. стоим.</th>
                                <th>Этапов</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${Object.entries(participantStats).map(([pid, stats]) => {
                                const p = State.findParticipant(parseInt(pid));
                                return `
                                    <tr>
                                        <td><strong>${p ? p.name : 'ID ' + pid}</strong></td>
                                        <td>${p ? p.rate.toLocaleString() + ' ₽/ч' : '-'}</td>
                                        <td>${formatHoursAndMinutes(stats.tMin)}</td>
                                        <td>${formatHoursAndMinutes(stats.tAvg)}</td>
                                        <td>${formatHoursAndMinutes(stats.tMax)}</td>
                                        <td>${stats.cMin.toLocaleString()} ₽</td>
                                        <td>${stats.cAvg.toLocaleString()} ₽</td>
                                        <td>${stats.cMax.toLocaleString()} ₽</td>
                                        <td>${stats.countAvg}</td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        }

        // Display impacts
        const impactsEl = document.getElementById('results-impacts');
        if (impactsEl) {
            let impactsHtml = '<div class="hp-card"><div class="hp-card-header"><div class="hp-card-title">🎯 Анализ влияния этапов</div></div>';
            
            State.part.forEach(p => {
                const impacts = Calculations.getParticipantImpacts(p.id);
                const workImpacts = impacts.filter(i => i.isResponsible);
                const waitImpacts = impacts.filter(i => !i.isResponsible);
                
                impactsHtml += `
                    <div style="margin-bottom:20px;padding:15px;background:#f8f9fa;border-radius:8px;border:1px solid #e9ecef;">
                        <h4 style="margin-bottom:10px;color:#333;">${p.name}</h4>
                        <div style="display:grid;grid-template-columns:1fr 1fr;gap:15px;">
                            <div>
                                <h5 style="font-size:13px;color:#28a745;margin-bottom:8px;">✅ Активная работа (ответственный)</h5>
                                ${Calculations.formatTopImpacts(workImpacts, time.min, time.avg, time.max, false)}
                            </div>
                            <div>
                                <h5 style="font-size:13px;color:#e65100;margin-bottom:8px;">⏳ Ожидание (не ответственный)</h5>
                                ${Calculations.formatTopImpacts(waitImpacts, time.min, time.avg, time.max, true)}
                            </div>
                        </div>
                    </div>
                `;
            });
            
            impactsHtml += '</div>';
            impactsEl.innerHTML = impactsHtml;
        }

        UI.toast('Результаты рассчитаны', 'success');
    },

    /** Export data as JSON */
    exportData() {
        const json = State.exportJSON();
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `process_${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        UI.toast('Данные экспортированы', 'success');
    },

    /** Import data from JSON */
    importData() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;
            
            const reader = new FileReader();
            reader.onload = (event) => {
                if (State.importJSON(event.target.result)) {
                    UI.renderParticipants();
                    UI.renderResources();
                    UI.renderSteps();
                    UI.renderStructure();
                    UI.toast('Данные импортированы', 'success');
                } else {
                    UI.toast('Ошибка импорта данных', 'error');
                }
            };
            reader.readAsText(file);
        };
        
        input.click();
    },

    /** Reset all data */
    resetData() {
        if (confirm('Вы уверены, что хотите удалить все данные?')) {
            State.reset();
            UI.renderParticipants();
            UI.renderResources();
            UI.renderSteps();
            UI.renderStructure();
            UI.toast('Все данные удалены', 'success');
        }
    },

    /** Copy step */
    copyStep(stepId) {
        const step = State.findStep(stepId);
        if (!step) return;
        
        const newStep = {
            ...step,
            id: Date.now(),
            isCopy: true,
            uiId: State.getNextUiId()
        };
        
        State.steps.push(newStep);
        UI.renderSteps();
        State.save();
        UI.toast('Этап скопирован', 'success');
    },

    /** Add step to structure */
    addStepToStructure(stepId) {
        const step = State.findStep(stepId);
        if (!step) return;
        
        State.structure.push({
            id: Date.now(),
            type: 'step',
            stepId: step.id
        });
        
        UI.renderStructure();
        State.save();
        UI.toast('Этап добавлен в структуру', 'success');
    },

    /** Remove step from structure */
    removeStepFromStructure(itemId) {
        const item = State.findAndRemoveItem(itemId);
        if (item) {
            UI.renderStructure();
            State.save();
            UI.toast('Этап удален из структуры', 'success');
        }
    },

    /** Render decomposition charts */
    renderDecompositionCharts() {
        Charts.renderDecompositionCharts();
    },

    /** Toggle fullscreen */
    toggleFullscreen() {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen();
        } else {
            document.exitFullscreen();
        }
    }
};

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});

// Make globally available
window.App = App;
