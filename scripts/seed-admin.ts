#!/usr/bin/env ts-node

import { runAdminSeeder } from '../src/database/seeders/admin.seeder';

console.log('🌱 Starting admin user seeder...\n');
runAdminSeeder();
