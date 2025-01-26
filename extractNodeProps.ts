import * as fs from 'fs';
import * as path from 'path';
import * as ts from 'typescript';

/**
 * Configuration interface for the extractor
 */
interface ExtractorConfig {
    sourceDir: string;  // Source directory containing node files
    outputFile: string; // Output file path
}

/**
 * Represents a structured node property with metadata
 */
interface NodePropertyWithMetadata {
    version: string;
    resource: string;
    operation: string;
    property: any;
    description?: string;
}

/**
 * Main class for extracting INodeProperties from node files
 */
class NodePropertiesExtractor {
    private config: ExtractorConfig;
    private properties: NodePropertyWithMetadata[] = [];

    constructor(config: ExtractorConfig) {
        this.config = config;
    }

    /**
     * Main execution method
     */
    public async execute() {
        console.log('Starting extraction process...');
        await this.scanDirectory(this.config.sourceDir);
        await this.writeOutput();
        console.log('Extraction complete!');
    }

    /**
     * Recursively scan directory for TypeScript files
     */
    private async scanDirectory(dir: string) {
        const files = fs.readdirSync(dir);

        for (const file of files) {
            const fullPath = path.join(dir, file);
            const stat = fs.statSync(fullPath);

            if (stat.isDirectory()) {
                await this.scanDirectory(fullPath);
            } else if (file.endsWith('.ts')) {
                await this.processFile(fullPath);
            }
        }
    }

    /**
     * Process a single TypeScript file
     */
    private async processFile(filePath: string) {
        console.log(`Processing file: ${filePath}`);
        const content = fs.readFileSync(filePath, 'utf-8');
        const sourceFile = ts.createSourceFile(
            filePath,
            content,
            ts.ScriptTarget.Latest,
            true
        );

        // Extract version from path
        const version = this.extractVersion(filePath);
        // Extract resource from path
        const resource = this.extractResource(filePath);
        // Extract operation from filename
        const operation = this.extractOperation(filePath);

        this.visitNode(sourceFile, version, resource, operation);
    }

    /**
     * Visit AST nodes to find INodeProperties
     */
    private visitNode(node: ts.Node, version: string, resource: string, operation: string) {
        if (ts.isVariableDeclaration(node) && node.type?.getText().includes('INodeProperties')) {
            const property = this.extractPropertyDefinition(node);
            if (property) {
                this.properties.push({
                    version,
                    resource,
                    operation,
                    property,
                    description: this.extractDescription(node)
                });
            }
        }

        node.forEachChild(child => this.visitNode(child, version, resource, operation));
    }

    /**
     * Extract version from file path
     */
    private extractVersion(filePath: string): string {
        const matches = filePath.match(/v\d+/);
        return matches ? matches[0] : 'unknown';
    }

    /**
     * Extract resource type from file path
     */
    private extractResource(filePath: string): string {
        const parts = filePath.split(path.sep);
        const actionsIndex = parts.indexOf('actions');
        if (actionsIndex !== -1 && actionsIndex + 1 < parts.length) {
            return parts[actionsIndex + 1];
        }
        return 'unknown';
    }

    /**
     * Extract operation from filename
     */
    private extractOperation(filePath: string): string {
        const filename = path.basename(filePath, '.ts');
        return filename.replace('.operation', '');
    }

    /**
     * Extract property definition from AST node
     */
    private extractPropertyDefinition(node: ts.VariableDeclaration): any {
        const initializer = node.initializer;
        if (initializer && ts.isObjectLiteralExpression(initializer)) {
            return this.parseObjectLiteral(initializer);
        }
        return null;
    }

    /**
     * Parse object literal to extract property values
     */
    private parseObjectLiteral(obj: ts.ObjectLiteralExpression): any {
        const result: any = {};
        obj.properties.forEach(prop => {
            if (ts.isPropertyAssignment(prop)) {
                const name = prop.name.getText();
                const value = this.parseValue(prop.initializer);
                result[name] = value;
            }
        });
        return result;
    }

    /**
     * Parse various types of values from AST nodes
     */
    private parseValue(node: ts.Expression): any {
        if (ts.isStringLiteral(node)) {
            return node.text;
        } else if (ts.isNumericLiteral(node)) {
            return Number(node.text);
        } else if (ts.isBooleanLiteral(node)) {
            return node.kind === ts.SyntaxKind.TrueKeyword;
        } else if (ts.isObjectLiteralExpression(node)) {
            return this.parseObjectLiteral(node);
        } else if (ts.isArrayLiteralExpression(node)) {
            return node.elements.map(element => this.parseValue(element));
        }
        return node.getText();
    }

    /**
     * Extract JSDoc description from node
     */
    private extractDescription(node: ts.Node): string | undefined {
        const jsDoc = ts.getJSDocTags(node);
        const description = jsDoc.find(tag => tag.tagName.getText() === 'description');
        return description?.comment as string | undefined;
    }

    /**
     * Write extracted properties to output file
     */
    private async writeOutput() {
        // Group properties by version and resource
        const grouped = this.groupProperties();
        
        let output = '// Auto-generated INodeProperties extraction\n';
        output += '// Generated on: ' + new Date().toISOString() + '\n\n';
        output += 'import type { INodeProperties } from \'n8n-workflow\';\n\n';

        // Write each version
        for (const [version, resources] of Object.entries(grouped)) {
            output += `// ----------------------------------------\n`;
            output += `// ${version.toUpperCase()} Node Properties\n`;
            output += `// ----------------------------------------\n\n`;

            // Write each resource
            for (const [resource, operations] of Object.entries(resources)) {
                output += `// ${resource} Properties\n`;
                output += `// =====================================\n\n`;

                // Write each operation
                for (const [operation, properties] of Object.entries(operations)) {
                    output += `/**\n`;
                    output += ` * ${operation} Operation Properties\n`;
                    output += ` * Resource: ${resource}\n`;
                    output += ` * Version: ${version}\n`;
                    output += ` */\n`;
                    output += `export const ${resource}_${operation}_${version}: INodeProperties[] = ${JSON.stringify(properties, null, 2)};\n\n`;
                }
            }
        }

        fs.writeFileSync(this.config.outputFile, output);
    }

    /**
     * Group properties by version, resource, and operation
     */
    private groupProperties() {
        const grouped: Record<string, Record<string, Record<string, any[]>>> = {};

        this.properties.forEach(prop => {
            if (!grouped[prop.version]) {
                grouped[prop.version] = {};
            }
            if (!grouped[prop.version][prop.resource]) {
                grouped[prop.version][prop.resource] = {};
            }
            if (!grouped[prop.version][prop.resource][prop.operation]) {
                grouped[prop.version][prop.resource][prop.operation] = [];
            }
            grouped[prop.version][prop.resource][prop.operation].push(prop.property);
        });

        return grouped;
    }
}

// Configuration
const config: ExtractorConfig = {
    sourceDir: path.join(__dirname, 'packages', 'nodes-base', 'nodes', 'Google', 'Drive'),
    outputFile: path.join(__dirname, 'extractedNodeProps.ts')
};

// Execute extraction
const extractor = new NodePropertiesExtractor(config);
extractor.execute().catch(console.error); 