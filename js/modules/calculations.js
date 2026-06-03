/* ============================================
   Process Mentor PRO — Calculations Module
   ============================================ */

const Calculations = {
    /** Calculate time for a structure item */
    calculateTime(item) {
        if (item.type === 'step') {
            const step = State.findStep(item.stepId);
            if (!step) return { min: 0, avg: 0, max: 0 };
            const avgTime = (step.timeMin + step.timeMax) / 2;
            return { min: step.timeMin, avg: avgTime, max: step.timeMax };
        }
        if (item.type === 'group') {
            const childResults = item.children.map(child => this.calculateTime(child));
            if (item.logic === 'AND') {
                return {
                    min: Math.max(...childResults.map(r => r.min)),
                    avg: Math.max(...childResults.map(r => r.avg)),
                    max: Math.max(...childResults.map(r => r.max))
                };
            } else if (item.logic === 'OR') {
                return this._calculateOR(childResults, item);
            } else if (item.logic === 'SEQ') {
                return {
                    min: childResults.reduce((sum, r) => sum + r.min, 0),
                    avg: childResults.reduce((sum, r) => sum + r.avg, 0),
                    max: childResults.reduce((sum, r) => sum + r.max, 0)
                };
            }
        }
        return { min: 0, avg: 0, max: 0 };
    },

    /** Calculate cost for a structure item */
    calculateCost(item) {
        if (item.type === 'step') {
            const step = State.findStep(item.stepId);
            if (!step) return { min: 0, avg: 0, max: 0 };
            
            const participants = step.respIds 
                ? step.respIds.map(id => State.findParticipant(id)).filter(p => p) 
                : [];
            
            const laborCostMin = participants.reduce((sum, p) => sum + (step.timeMin / 60) * p.rate, 0);
            const laborCostMax = participants.reduce((sum, p) => sum + (step.timeMax / 60) * p.rate, 0);
            const laborCostAvg = (laborCostMin + laborCostMax) / 2;

            let stepInputResourcesCost = 0;
            if (step.inputs && Array.isArray(step.inputs)) {
                const allOutputs = this._getAllStepOutputs();
                step.inputs.forEach(resName => {
                    if (!allOutputs.has(resName)) {
                        const resource = State.findResource(resName);
                        if (resource && resource.cost) {
                            stepInputResourcesCost += resource.cost;
                        }
                    }
                });
            }

            return { 
                min: laborCostMin + stepInputResourcesCost, 
                avg: laborCostAvg + stepInputResourcesCost, 
                max: laborCostMax + stepInputResourcesCost 
            };
        }
        
        if (item.type === 'group') {
            const childResults = item.children.map(child => this.calculateCost(child));
            if (item.logic === 'AND' || item.logic === 'SEQ') {
                return {
                    min: childResults.reduce((sum, r) => sum + r.min, 0),
                    avg: childResults.reduce((sum, r) => sum + r.avg, 0),
                    max: childResults.reduce((sum, r) => sum + r.max, 0)
                };
            } else if (item.logic === 'OR') {
                return this._calculateOR(childResults, item);
            }
        }
        return { min: 0, avg: 0, max: 0 };
    },

    /** Calculate man-hours for a structure item */
    calculateManHours(item) {
        if (item.type === 'step') {
            const step = State.findStep(item.stepId);
            if (!step) return { min: 0, avg: 0, max: 0 };
            const participantCount = step.respIds ? step.respIds.length : 1;
            const mhMin = (step.timeMin / 60) * participantCount;
            const mhMax = (step.timeMax / 60) * participantCount;
            const mhAvg = (mhMin + mhMax) / 2;
            return { min: mhMin, avg: mhAvg, max: mhMax };
        }
        if (item.type === 'group') {
            const childResults = item.children.map(child => this.calculateManHours(child));
            if (item.logic === 'AND' || item.logic === 'SEQ') {
                return {
                    min: childResults.reduce((sum, r) => sum + r.min, 0),
                    avg: childResults.reduce((sum, r) => sum + r.avg, 0),
                    max: childResults.reduce((sum, r) => sum + r.max, 0)
                };
            } else if (item.logic === 'OR') {
                return this._calculateOR(childResults, item);
            }
        }
        return { min: 0, avg: 0, max: 0 };
    },

    /** Calculate step cost with given time */
    calculateStepCost(step, timeMinutes) {
        if (!step || !step.respIds || step.respIds.length === 0) return 0;
        const participants = step.respIds.map(id => State.findParticipant(id)).filter(p => p);
        const totalRate = participants.reduce((sum, p) => sum + (p.rate || 0), 0);
        return (timeMinutes / 60) * totalRate;
    },

    /** Calculate step man-hours */
    calculateStepManHours(step, timeMinutes) {
        if (!step) return 0;
        const participantCount = step.respIds ? step.respIds.length : 1;
        return (timeMinutes / 60) * participantCount;
    },

    /** Collect participant stats */
    collectParticipantStats(item, participantStats, scenario) {
        if (item.type === 'step') {
            const step = State.findStep(item.stepId);
            if (!step || !step.respIds || step.respIds.length === 0) return;
            
            step.respIds.forEach(participantId => {
                const part = State.findParticipant(participantId);
                if (!part) return;
                
                let timeToUse, costToUse, hoursToUse;
                
                if (scenario === 'min') {
                    timeToUse = step.timeMin;
                    costToUse = (step.timeMin / 60) * part.rate;
                    hoursToUse = step.timeMin / 60;
                } else if (scenario === 'max') {
                    timeToUse = step.timeMax;
                    costToUse = (step.timeMax / 60) * part.rate;
                    hoursToUse = step.timeMax / 60;
                } else {
                    const avgTime = (step.timeMin + step.timeMax) / 2;
                    timeToUse = avgTime;
                    costToUse = (avgTime / 60) * part.rate;
                    hoursToUse = avgTime / 60;
                }

                if (!participantStats[participantId]) {
                    participantStats[participantId] = { 
                        tMin: 0, tMax: 0, tAvg: 0, 
                        cMin: 0, cMax: 0, cAvg: 0, 
                        mhMin: 0, mhMax: 0, mhAvg: 0, 
                        countMin: 0, countMax: 0, countAvg: 0 
                    };
                }

                const S = scenario.charAt(0).toUpperCase() + scenario.slice(1);
                participantStats[participantId][`t${S}`] += timeToUse;
                participantStats[participantId][`c${S}`] += costToUse;
                participantStats[participantId][`mh${S}`] += hoursToUse;
                participantStats[participantId][`count${S}`]++;
            });
            return;
        }

        if (item.type === 'group') {
            if (item.logic === 'AND' || item.logic === 'SEQ') {
                item.children.forEach(child => this.collectParticipantStats(child, participantStats, scenario));
            } else if (item.logic === 'OR') {
                this._collectORParticipantStats(item, participantStats, scenario);
            }
        }
    },

    /** Get participant impacts */
    getParticipantImpacts(participantId) {
        const impacts = [];
        
        const traverse = (node, probability) => {
            if (node.type === 'step') {
                const step = State.findStep(node.stepId);
                if (step) {
                    const isResponsible = step.respIds && step.respIds.includes(participantId);
                    const factor = probability;
                    impacts.push({
                        name: step.action,
                        isResponsible,
                        tMin: step.timeMin * factor,
                        tAvg: ((step.timeMin + step.timeMax) / 2) * factor,
                        tMax: step.timeMax * factor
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
        impacts.sort((a, b) => b.tAvg - a.tAvg);
        return impacts;
    },

    /** Format top impacts */
    formatTopImpacts(impactList, baseMin, baseAvg, baseMax, isNegative = false) {
        if (impactList.length === 0) return '<span style="color:#999;font-size:11px">—</span>';
        
        return impactList.slice(0, 5).map(item => {
            const pMin = baseMin > 0 ? (item.tMin / baseMin * 100) : 0;
            const pAvg = baseAvg > 0 ? (item.tAvg / baseAvg * 100) : 0;
            const pMax = baseMax > 0 ? (item.tMax / baseMax * 100) : 0;
            
            const style = isNegative ? 'color:#e65100' : 'color:#2a7a39';

            return `
                <div style="font-size:11px; margin-bottom:4px; line-height:1.2; border-bottom:1px dashed #eee; padding-bottom:2px;">
                    <span style="font-weight:600; color:#333">${item.name}</span><br>
                    <span style="${style}">
                        Мин: ${isNegative ? '-' : '+'}${pMin.toFixed(1)}%, 
                        Прогн.: ${isNegative ? '-' : '+'}${pAvg.toFixed(1)}%, 
                        Макс: ${isNegative ? '-' : '+'}${pMax.toFixed(1)}%
                    </span>
                </div>
            `;
        }).join('');
    },

    /** Calculate all results */
    calculateResults() {
        if (State.structure.length === 0) return null;

        const formatHoursAndMinutes = (totalMinutes) => {
            const minutes = Math.round(totalMinutes);
            const hours = minutes / 60;
            return `${hours.toFixed(1)} ч (${minutes} мин)`;
        };

        const timeMin = this.calculateTime(State.structure[0]);
        const costMin = this.calculateCost(State.structure[0]);
        const mhMin = this.calculateManHours(State.structure[0]);

        // Collect participant stats
        const participantStats = {};
        ['min', 'avg', 'max'].forEach(scenario => {
            State.structure.forEach(item => {
                this.collectParticipantStats(item, participantStats, scenario);
            });
        });

        return {
            time: timeMin,
            cost: costMin,
            manHours: mhMin,
            participantStats,
            formatHoursAndMinutes
        };
    },

    // ===== PRIVATE HELPERS =====

    _calculateOR(childResults, item) {
        const min = Math.min(...childResults.map(r => r.min));
        const max = Math.max(...childResults.map(r => r.max));
        
        let weightedAvg = 0;
        item.children.forEach((child, idx) => {
            let prob = (child.probability !== undefined) ? child.probability : (100 / item.children.length);
            weightedAvg += childResults[idx].avg * (prob / 100);
        });
        return { min, avg: weightedAvg, max };
    },

    _getAllStepOutputs() {
        const allStepOutputs = new Set();
        State.steps.forEach(s => {
            if (s.outputs && Array.isArray(s.outputs)) {
                s.outputs.forEach(r => allStepOutputs.add(r));
            }
        });
        return allStepOutputs;
    },

    _collectORParticipantStats(item, participantStats, scenario) {
        if (scenario === 'min' || scenario === 'max') {
            const allChildStats = item.children.map(child => {
                const stats = {};
                this.collectParticipantStats(child, stats, scenario);
                return stats;
            });
            
            const allPids = new Set();
            allChildStats.forEach(s => Object.keys(s).forEach(pid => allPids.add(pid)));

            allPids.forEach(pid => {
                if (!participantStats[pid]) {
                    participantStats[pid] = { 
                        tMin: 0, tMax: 0, tAvg: 0, 
                        cMin: 0, cMax: 0, cAvg: 0, 
                        mhMin: 0, mhMax: 0, mhAvg: 0, 
                        countMin: 0, countMax: 0, countAvg: 0 
                    };
                }
                const S = scenario.charAt(0).toUpperCase() + scenario.slice(1);
                const values = allChildStats.map(s => s[pid] ? s[pid][`t${S}`] : 0);
                participantStats[pid][`t${S}`] += (scenario === 'min') ? Math.min(...values) : Math.max(...values);
                
                const cValues = allChildStats.map(s => s[pid] ? s[pid][`c${S}`] : 0);
                participantStats[pid][`c${S}`] += (scenario === 'min') ? Math.min(...cValues) : Math.max(...cValues);
                
                const mhValues = allChildStats.map(s => s[pid] ? s[pid][`mh${S}`] : 0);
                participantStats[pid][`mh${S}`] += (scenario === 'min') ? Math.min(...mhValues) : Math.max(...mhValues);
            });
        } else if (scenario === 'avg') {
            item.children.forEach(child => {
                const childStats = {};
                this.collectParticipantStats(child, childStats, 'avg');
                let prob = (child.probability !== undefined) ? child.probability : (100 / item.children.length);
                const weight = prob / 100;

                Object.keys(childStats).forEach(pid => {
                    if (!participantStats[pid]) {
                        participantStats[pid] = { 
                            tMin: 0, tMax: 0, tAvg: 0, 
                            cMin: 0, cMax: 0, cAvg: 0, 
                            mhMin: 0, mhMax: 0, mhAvg: 0, 
                            countMin: 0, countMax: 0, countAvg: 0 
                        };
                    }
                    participantStats[pid].tAvg += childStats[pid].tAvg * weight;
                    participantStats[pid].cAvg += childStats[pid].cAvg * weight;
                    participantStats[pid].mhAvg += childStats[pid].mhAvg * weight;
                });
            });
        }
    }
};

window.Calculations = Calculations;
