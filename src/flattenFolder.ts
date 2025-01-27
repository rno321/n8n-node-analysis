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

function processDirectory(dir: string, outputContent: string[] = [], baseDir: string = dir): string[] {
    const items = fs.readdirSync(dir);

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
            const relativePath = path.relative(baseDir, fullPath).replace(/\\/g, '/');
            outputContent.push(`\n// ./${relativePath}\n`);
            outputContent.push(fs.readFileSync(fullPath, 'utf8'));
            outputContent.push('\n');
        }
    }

    return outputContent;
}

function flattenFolder(inputDir: string, outputFile: string): void {
    console.log(`Processing directory: ${inputDir}`);
    console.log(`Output will be written to: ${outputFile}`);

    const content = processDirectory(inputDir);
    fs.writeFileSync(outputFile, content.join(''), 'utf8');
    
    console.log('Processing complete!');
}

// If running directly (not imported as a module)
if (require.main === module) {
    const inputDir = process.argv[2];
    const outputFile = process.argv[3] || 'flattened_output.txt';

    if (!inputDir) {
        console.error('Please provide an input directory path');
        process.exit(1);
    }

    flattenFolder(inputDir, outputFile);
}

export { flattenFolder }; 