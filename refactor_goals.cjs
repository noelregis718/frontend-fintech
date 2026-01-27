const fs = require('fs');
const path = require('path');

const goalsPath = "e:\\Internship\\AnkFin Low Tier Version\\src\\Pages\\Goals.jsx";

function refactorGoals() {
    const content = fs.readFileSync(goalsPath, 'utf8');
    const lines = content.split('\n');
    
    // Lines to remove (1-based index from view_file, so 0-based index is n-1)
    // Ranges:
    // 528-542 (15 lines)
    // 574-575 (2 lines)
    // 579-593 (15 lines)
    // 698-699 (2 lines)
    
    const rangesToRemove = [
        { start: 528, end: 542 },
        { start: 574, end: 575 },
        { start: 579, end: 593 },
        { start: 698, end: 699 }
    ];
    
    // Create a set of line indices to remove
    const linesToRemove = new Set();
    rangesToRemove.forEach(range => {
        for (let i = range.start; i <= range.end; i++) {
            linesToRemove.add(i - 1); // convert to 0-based
        }
    });
    
    const newLines = lines.filter((_, index) => !linesToRemove.has(index));
    
    const newContent = newLines.join('\n');
    
    fs.writeFileSync(goalsPath, newContent, 'utf8');
    console.log(`✅ Refactored Goals.jsx: Removed ${lines.length - newLines.length} lines.`);
}

refactorGoals();
