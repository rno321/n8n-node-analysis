# n8n Node Properties Extractor

A TypeScript utility for extracting and analyzing INodeProperties from n8n node files. This tool helps developers understand and document node properties across different versions and resources.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure environment:
```bash
cp .env.example .env
```

Edit `.env` with your source and output paths:
```env
SOURCE_DIR=packages/nodes-base/nodes/Google/Drive
OUTPUT_FILE=extractedNodeProps.ts
```

## Usage

### Development
```bash
npm run dev
```

### Production
```bash
npm run build
npm start
```

### Testing
```bash
npm test
```

## Project Structure
```
.
├── src/
│   ├── extractNodeProps.ts     # Main extractor logic
│   └── __tests__/             # Test files
├── dist/                      # Compiled output
├── .env                       # Local configuration
└── .env.example              # Configuration template
```

## Dependencies

- Node.js & npm
- TypeScript v5.3.3
- Jest for testing
- ts-node for development
- dotenv for configuration

## Scripts

- `npm run build` - Compile TypeScript to JavaScript
- `npm start` - Run compiled version
- `npm run dev` - Run with ts-node (development)
- `npm test` - Run Jest tests

## Output Format

The tool generates a TypeScript file containing extracted INodeProperties, organized by:
- Version
- Resource
- Operation

Example output structure:
```typescript
export const resource_operation_version: INodeProperties[] = [
    // ... extracted properties
];
```

## License

ISC 