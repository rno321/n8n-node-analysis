import { NodePropertiesExtractor } from '../../extractNodeProps';
import * as path from 'path';

describe('NodePropertiesExtractor', () => {
    it('should create an instance', () => {
        const config = {
            sourceDir: path.join(process.cwd(), 'test-data'),
            outputFile: path.join(process.cwd(), 'test-output.ts')
        };
        const extractor = new NodePropertiesExtractor(config);
        expect(extractor).toBeDefined();
    });
}); 