/* ============================================
   Process Mentor PRO — Charts Module
   ============================================ */

const Charts = {
    /** Chart.js instances cache */
    _instances: {},

    /** Destroy all chart instances */
    destroyAll() {
        Object.values(this._instances).forEach(chart => {
            if (chart && typeof chart.destroy === 'function') {
                chart.destroy();
            }
        });
        this._instances = {};
    },

    /** Create or update a chart */
    createChart(canvasId, config) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return null;
        
        // Destroy existing instance
        if (this._instances[canvasId]) {
            this._instances[canvasId].destroy();
        }
        
        try {
            const ctx = canvas.getContext('2d');
            this._instances[canvasId] = new Chart(ctx, config);
            return this._instances[canvasId];
        } catch (e) {
            console.error(`Chart error for ${canvasId}:`, e);
            return null;
        }
    },

    /** Render decomposition charts */
    renderDecompositionCharts() {
        if (State.structure.length === 0) {
            UI.toast('Добавьте элементы в структуру', 'error');
            return;
        }

        this.destroyAll();
        
        const results = Calculations.calculateResults();
        if (!results) return;

        // Collect all step-level data
        const stepData = this._collectStepData();
        
        // Render time charts
        this._renderTimeCharts(stepData);
        
        // Render cost charts
        this._renderCostCharts(stepData);
        
        // Render man-hours charts
        this._renderManHoursCharts(stepData);
        
        // Render participant charts
        this._renderParticipantCharts(results.participantStats);
    },

    /** Collect step-level data from structure */
    _collectStepData() {
        const steps = [];
        const traverse = (node, probability) => {
            if (node.type === 'step') {
                const step = State.findStep(node.stepId);
                if (step) {
                    steps.push({
                        name: `#${step.uiId} ${step.action}`,
                        step,
                        probability
                    });
                }
            } else if (node.type === 'group') {
                node.children.forEach(child => {
                    let childProb = probability;
                    if (node.logic === 'OR') {
                        const prob = (child.probability !== undefined) ? child.probability : (100 / node.children.length);
                        childProb = probability * (prob / 100);
                    }
                    traverse(child, childProb);
                });
            }
        };
        
        State.structure.forEach(node => traverse(node, 1));
        return steps;
    },

    /** Render time charts */
    _renderTimeCharts(stepData) {
        const labels = stepData.map(s => s.name);
        
        const minData = stepData.map(s => s.step.timeMin);
        const avgData = stepData.map(s => (s.step.timeMin + s.step.timeMax) / 2);
        const maxData = stepData.map(s => s.step.timeMax);
        
        const colors = this._generateColors(stepData.length);
        
        this.createChart('chart-decomp-time-min', {
            type: 'bar',
            data: {
                labels,
                datasets: [{
                    label: 'Мин. время (мин)',
                    data: minData,
                    backgroundColor: colors.map(c => c + '80'),
                    borderColor: colors,
                    borderWidth: 1
                }]
            },
            options: this._getDefaultOptions('Минимальное время по этапам (мин)')
        });
        
        this.createChart('chart-decomp-time-avg', {
            type: 'bar',
            data: {
                labels,
                datasets: [{
                    label: 'Среднее время (мин)',
                    data: avgData,
                    backgroundColor: colors.map(c => c + '80'),
                    borderColor: colors,
                    borderWidth: 1
                }]
            },
            options: this._getDefaultOptions('Среднее время по этапам (мин)')
        });
        
        this.createChart('chart-decomp-time-max', {
            type: 'bar',
            data: {
                labels,
                datasets: [{
                    label: 'Макс. время (мин)',
                    data: maxData,
                    backgroundColor: colors.map(c => c + '80'),
                    borderColor: colors,
                    borderWidth: 1
                }]
            },
            options: this._getDefaultOptions('Максимальное время по этапам (мин)')
        });
    },

    /** Render cost charts */
    _renderCostCharts(stepData) {
        const labels = stepData.map(s => s.name);
        
        const minData = stepData.map(s => {
            const participants = s.step.respIds 
                ? s.step.respIds.map(id => State.findParticipant(id)).filter(p => p) 
                : [];
            return participants.reduce((sum, p) => sum + (s.step.timeMin / 60) * p.rate, 0);
        });
        
        const avgData = stepData.map(s => {
            const avgTime = (s.step.timeMin + s.step.timeMax) / 2;
            const participants = s.step.respIds 
                ? s.step.respIds.map(id => State.findParticipant(id)).filter(p => p) 
                : [];
            return participants.reduce((sum, p) => sum + (avgTime / 60) * p.rate, 0);
        });
        
        const maxData = stepData.map(s => {
            const participants = s.step.respIds 
                ? s.step.respIds.map(id => State.findParticipant(id)).filter(p => p) 
                : [];
            return participants.reduce((sum, p) => sum + (s.step.timeMax / 60) * p.rate, 0);
        });
        
        const colors = this._generateColors(stepData.length);
        
        this.createChart('chart-decomp-cost-min', {
            type: 'bar',
            data: {
                labels,
                datasets: [{
                    label: 'Мин. стоимость (руб)',
                    data: minData,
                    backgroundColor: colors.map(c => c + '80'),
                    borderColor: colors,
                    borderWidth: 1
                }]
            },
            options: this._getDefaultOptions('Минимальная стоимость по этапам (руб)')
        });
        
        this.createChart('chart-decomp-cost-avg', {
            type: 'bar',
            data: {
                labels,
                datasets: [{
                    label: 'Средняя стоимость (руб)',
                    data: avgData,
                    backgroundColor: colors.map(c => c + '80'),
                    borderColor: colors,
                    borderWidth: 1
                }]
            },
            options: this._getDefaultOptions('Средняя стоимость по этапам (руб)')
        });
        
        this.createChart('chart-decomp-cost-max', {
            type: 'bar',
            data: {
                labels,
                datasets: [{
                    label: 'Макс. стоимость (руб)',
                    data: maxData,
                    backgroundColor: colors.map(c => c + '80'),
                    borderColor: colors,
                    borderWidth: 1
                }]
            },
            options: this._getDefaultOptions('Максимальная стоимость по этапам (руб)')
        });
    },

    /** Render man-hours charts */
    _renderManHoursCharts(stepData) {
        const labels = stepData.map(s => s.name);
        
        const minData = stepData.map(s => {
            const count = s.step.respIds ? s.step.respIds.length : 1;
            return (s.step.timeMin / 60) * count;
        });
        
        const avgData = stepData.map(s => {
            const avgTime = (s.step.timeMin + s.step.timeMax) / 2;
            const count = s.step.respIds ? s.step.respIds.length : 1;
            return (avgTime / 60) * count;
        });
        
        const maxData = stepData.map(s => {
            const count = s.step.respIds ? s.step.respIds.length : 1;
            return (s.step.timeMax / 60) * count;
        });
        
        const colors = this._generateColors(stepData.length);
        
        this.createChart('chart-decomp-mh-min', {
            type: 'bar',
            data: {
                labels,
                datasets: [{
                    label: 'Мин. человеко-часы',
                    data: minData,
                    backgroundColor: colors.map(c => c + '80'),
                    borderColor: colors,
                    borderWidth: 1
                }]
            },
            options: this._getDefaultOptions('Минимальные человеко-часы по этапам')
        });
        
        this.createChart('chart-decomp-mh-avg', {
            type: 'bar',
            data: {
                labels,
                datasets: [{
                    label: 'Средние человеко-часы',
                    data: avgData,
                    backgroundColor: colors.map(c => c + '80'),
                    borderColor: colors,
                    borderWidth: 1
                }]
            },
            options: this._getDefaultOptions('Средние человеко-часы по этапам')
        });
        
        this.createChart('chart-decomp-mh-max', {
            type: 'bar',
            data: {
                labels,
                datasets: [{
                    label: 'Макс. человеко-часы',
                    data: maxData,
                    backgroundColor: colors.map(c => c + '80'),
                    borderColor: colors,
                    borderWidth: 1
                }]
            },
            options: this._getDefaultOptions('Максимальные человеко-часы по этапам')
        });
    },

    /** Render participant charts */
    _renderParticipantCharts(participantStats) {
        const pids = Object.keys(participantStats);
        if (pids.length === 0) return;
        
        const labels = pids.map(pid => {
            const p = State.findParticipant(parseInt(pid));
            return p ? p.name : `ID ${pid}`;
        });
        
        const colors = this._generateColors(pids.length);
        
        // Time chart
        this.createChart('chart-decomp-time-participants', {
            type: 'bar',
            data: {
                labels,
                datasets: [
                    {
                        label: 'Мин. время (мин)',
                        data: pids.map(pid => participantStats[pid].tMin),
                        backgroundColor: colors.map(c => c + '80'),
                        borderColor: colors,
                        borderWidth: 1
                    },
                    {
                        label: 'Среднее время (мин)',
                        data: pids.map(pid => participantStats[pid].tAvg),
                        backgroundColor: colors.map(c => c + '40'),
                        borderColor: colors,
                        borderWidth: 1,
                        borderDash: [5, 5]
                    },
                    {
                        label: 'Макс. время (мин)',
                        data: pids.map(pid => participantStats[pid].tMax),
                        backgroundColor: 'transparent',
                        borderColor: colors,
                        borderWidth: 2,
                        type: 'line'
                    }
                ]
            },
            options: this._getDefaultOptions('Распределение времени по участникам (мин)')
        });
        
        // Cost chart
        this.createChart('chart-decomp-cost-participants', {
            type: 'bar',
            data: {
                labels,
                datasets: [
                    {
                        label: 'Мин. стоимость (руб)',
                        data: pids.map(pid => participantStats[pid].cMin),
                        backgroundColor: colors.map(c => c + '80'),
                        borderColor: colors,
                        borderWidth: 1
                    },
                    {
                        label: 'Средняя стоимость (руб)',
                        data: pids.map(pid => participantStats[pid].cAvg),
                        backgroundColor: colors.map(c => c + '40'),
                        borderColor: colors,
                        borderWidth: 1,
                        borderDash: [5, 5]
                    },
                    {
                        label: 'Макс. стоимость (руб)',
                        data: pids.map(pid => participantStats[pid].cMax),
                        backgroundColor: 'transparent',
                        borderColor: colors,
                        borderWidth: 2,
                        type: 'line'
                    }
                ]
            },
            options: this._getDefaultOptions('Распределение стоимости по участникам (руб)')
        });
        
        // Man-hours chart
        this.createChart('chart-decomp-mh-participants', {
            type: 'bar',
            data: {
                labels,
                datasets: [
                    {
                        label: 'Мин. человеко-часы',
                        data: pids.map(pid => participantStats[pid].mhMin),
                        backgroundColor: colors.map(c => c + '80'),
                        borderColor: colors,
                        borderWidth: 1
                    },
                    {
                        label: 'Средние человеко-часы',
                        data: pids.map(pid => participantStats[pid].mhAvg),
                        backgroundColor: colors.map(c => c + '40'),
                        borderColor: colors,
                        borderWidth: 1,
                        borderDash: [5, 5]
                    },
                    {
                        label: 'Макс. человеко-часы',
                        data: pids.map(pid => participantStats[pid].mhMax),
                        backgroundColor: 'transparent',
                        borderColor: colors,
                        borderWidth: 2,
                        type: 'line'
                    }
                ]
            },
            options: this._getDefaultOptions('Распределение человеко-часов по участникам')
        });
    },

    /** Generate colors array */
    _generateColors(count) {
        const baseColors = [
            '#007bff', '#28a745', '#dc3545', '#ffc107', '#17a2b8',
            '#6f42c1', '#fd7e14', '#20c997', '#e83e8c', '#6610f2',
            '#d63384', '#198754', '#0dcaf0', '#ff6b6b', '#4ecdc4'
        ];
        
        const colors = [];
        for (let i = 0; i < count; i++) {
            colors.push(baseColors[i % baseColors.length]);
        }
        return colors;
    },

    /** Get default chart options */
    _getDefaultOptions(title) {
        return {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'bottom',
                    labels: {
                        font: { size: 11 },
                        padding: 15
                    }
                },
                title: {
                    display: true,
                    text: title,
                    font: { size: 14, weight: 'bold' },
                    padding: { bottom: 15 }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: {
                        color: 'rgba(0,0,0,0.05)'
                    }
                },
                x: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        maxRotation: 45,
                        font: { size: 10 }
                    }
                }
            }
        };
    }
};

window.Charts = Charts;
