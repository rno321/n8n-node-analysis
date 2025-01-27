import { flattenFolder } from './flattenFolder';
import * as path from 'path';

const inputDir = path.resolve(__dirname, '../node_examples/Drive');
const outputFile = path.resolve(__dirname, '../extracted_data/flattened_drive.txt');

flattenFolder(inputDir, outputFile); 