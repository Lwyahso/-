import { Suspense } from 'react';
import ProductListPage from './ProductList';
export const dynamic = 'force-dynamic';
export default function ProductsPage() { return <Suspense><ProductListPage /></Suspense>; }
