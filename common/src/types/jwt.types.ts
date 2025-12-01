export interface JwtPayload {
  sub: string; 
  email: string;
  role: string;
  type: 'admin' | 'warehouse' | 'vendor-staff' | 'warehouse-staff' | 'admin-staff';
  warehouseId?: string; 
  vendorId?: string; 
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}
