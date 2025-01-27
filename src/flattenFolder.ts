import * as fs from 'fs';
import * as path from 'path';

function getLatestVersion(dir: string): string | null {
    const items = fs.readdirSync(dir);
    const versionDirs = items
        .filter(item => fs.statSync(path.join(dir, item)).isDirectory())
        .filter(item => /^v\d+$/.test(item))
        .sort((a, b) => {
            const vA = parseInt(a.substring(1));
            const vB = parseInt(b.substring(1));
            return vB - vA;
        });
    
    return versionDirs.length > 0 ? versionDirs[0] : null;
}

function shouldProcessFile(filePath: string): boolean {
    // Ignore SVG files and test folders
    if (filePath.endsWith('.svg') || filePath.includes('test')) {
        return false;
    }
    return true;
}

function findClosingBracket(str: string, start: number): number {
    let depth = 1;
    let i = start;
    
    while (i < str.length && depth > 0) {
        if (str[i] === '[') depth++;
        if (str[i] === ']') depth--;
        i++;
    }
    
    return depth === 0 ? i - 1 : -1;
}

function extractNodeProperties(fileContent: string): Array<{name: string, content: string}> {
    const properties: Array<{name: string, content: string}> = [];
    
    try {
        // First, find all export statements with INodeProperties
        const matches = fileContent.matchAll(/(?:export\s+)?const\s+([a-zA-Z0-9]+Properties|properties)\s*:\s*INodeProperties\s*\[\s*\]?\s*=\s*\[/g);
        
        for (const match of matches) {
            const startPos = match.index!;
            const openBracketPos = fileContent.indexOf('[', startPos + match[0].length - 1);
            
            if (openBracketPos === -1) continue;
            
            const closeBracketPos = findClosingBracket(fileContent, openBracketPos + 1);
            
            if (closeBracketPos === -1) {
                console.warn('Could not find closing bracket for INodeProperties array');
                continue;
            }
            
            const name = match[1];
            let content = fileContent.substring(startPos, closeBracketPos + 1);
            
            // Look for the next semicolon after the array
            let endPos = closeBracketPos + 1;
            while (endPos < fileContent.length && fileContent[endPos] !== ';') {
                endPos++;
            }
            if (endPos < fileContent.length) {
                content += fileContent[endPos];
            }
            
            properties.push({ name, content });
        }
    } catch (error) {
        console.error('Error extracting node properties:', error);
    }
    
    return properties;
}

function processDirectory(dir: string, outputContent: string[] = [], baseDir: string = dir): string[] {
    const items = fs.readdirSync(dir);

    // Add TypeScript header if this is the start
    if (outputContent.length === 0) {
        outputContent.push('// Auto-generated file containing all INodeProperties from the Drive node\n');
        outputContent.push('import { INodeProperties } from \'n8n-workflow\';\n\n');
    }

    // Check if we have version folders
    const latestVersion = getLatestVersion(dir);

    for (const item of items) {
        const fullPath = path.join(dir, item);
        const stat = fs.statSync(fullPath);

        // Skip if it's a version folder that's not the latest
        if (stat.isDirectory() && /^v\d+$/.test(item) && item !== latestVersion) {
            continue;
        }

        if (stat.isDirectory()) {
            processDirectory(fullPath, outputContent, baseDir);
        } else if (stat.isFile() && shouldProcessFile(fullPath)) {
            try {
                const fileContent = fs.readFileSync(fullPath, 'utf8');
                const nodeProperties = extractNodeProperties(fileContent);
                
                if (nodeProperties.length > 0) {
                    const relativePath = path.relative(baseDir, fullPath).replace(/\\/g, '/');
                    outputContent.push(`// From: ./${relativePath}\n`);
                    nodeProperties.forEach(({ name, content }) => {
                        outputContent.push(content);
                        outputContent.push('\n\n');
                    });
                }
            } catch (error) {
                console.error(`Error processing file ${fullPath}:`, error);
            }
        }
    }

    return outputContent;
}

function flattenFolder(inputDir: string, outputFile: string): void {
    console.log(`Processing directory: ${inputDir}`);
    console.log(`Output will be written to: ${outputFile}`);

    try {
        // Ensure the output directory exists
        const outputDir = path.dirname(outputFile);
        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
        }

        const content = processDirectory(inputDir);
        fs.writeFileSync(outputFile, content.join(''), 'utf8');
        
        console.log('Processing complete!');
    } catch (error) {
        console.error('Error flattening folder:', error);
    }
}

// If running directly (not imported as a module)
if (require.main === module) {
    const inputDir = process.argv[2];
    const outputFile = process.argv[3] || 'flattened_output.ts';

    if (!inputDir) {
        console.error('Please provide an input directory path');
        process.exit(1);
    }

    flattenFolder(inputDir, outputFile);
}

export { flattenFolder }; 