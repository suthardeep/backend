import { DataSource } from 'typeorm';
import { dataSourceConfig } from './database.config';

export const AppDataSource = new DataSource(dataSourceConfig);