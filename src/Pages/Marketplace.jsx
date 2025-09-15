import React, { useState, useEffect } from 'react';
import { ProductsService } from '../services/api/productsService';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Briefcase, Zap, ArrowRight, Search, Filter, ChevronDown, Store } from 'lucide-react';
import { motion } from 'framer-motion';

const ProductCard = ({ product, onSelect }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -5, boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)' }}
      className="bg-white rounded-xl border border-gray-200 overflow-hidden cursor-pointer"
      onClick={() => onSelect(product)}
    >
      <div className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <img src={product.provider_logo_url} alt={`${product.provider} logo`} className="w-12 h-12 rounded-lg object-contain border p-1" />
            <div>
              <h3 className="font-bold text-lg text-gray-900">{product.name}</h3>
              <p className="text-sm text-gray-500">{product.provider}</p>
            </div>
          </div>
          {product.apy && <Badge variant="secondary" className="bg-green-100 text-green-800">{product.apy}% APY</Badge>}
        </div>
        <p className="text-gray-600 mt-4 text-sm">{product.description}</p>
      </div>
      <div className="px-6 py-3 bg-slate-50 border-t flex justify-between items-center">
        <span className="text-xs font-semibold text-indigo-600 uppercase">{product.category}</span>
        <div className="flex items-center text-sm text-indigo-600 font-medium">
          Learn More <ArrowRight className="w-4 h-4 ml-1" />
        </div>
      </div>
    </motion.div>
  );
};

const ProductSimplifier = ({ product, onBack }) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="bg-white rounded-xl border border-gray-200 shadow-lg"
    >
      <CardHeader>
        <Button variant="ghost" onClick={onBack} className="mb-4 text-gray-600 -ml-4">
          &larr; Back to Marketplace
        </Button>
        <div className="flex items-center gap-4">
          <img src={product.provider_logo_url} alt={`${product.provider} logo`} className="w-16 h-16 rounded-lg object-contain border p-2" />
          <div>
            <CardTitle className="text-2xl font-bold text-gray-900">{product.name}</CardTitle>
            <p className="text-gray-500">{product.provider}</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-2 p-4 bg-slate-50 rounded-lg">
            <h4 className="font-semibold text-gray-800">What It Is</h4>
            <p className="text-sm text-gray-600">{product.simplified_details.what_it_is}</p>
          </div>
          <div className="space-y-2 p-4 bg-slate-50 rounded-lg">
            <h4 className="font-semibold text-gray-800">Best For</h4>
            <p className="text-sm text-gray-600">{product.simplified_details.best_for}</p>
          </div>
          <div className="space-y-2 p-4 bg-slate-50 rounded-lg">
            <h4 className="font-semibold text-gray-800">The Risks</h4>
            <p className="text-sm text-gray-600">{product.simplified_details.risks}</p>
          </div>
          <div className="space-y-2 p-4 bg-yellow-50 border-yellow-200 border rounded-lg">
            <h4 className="font-semibold text-yellow-900 flex items-center gap-2"><Zap className="w-4 h-4"/>Pro Tip</h4>
            <p className="text-sm text-yellow-800">{product.simplified_details.pro_tip}</p>
          </div>
        </div>
        <div className="text-center pt-4">
          <Button className="bg-indigo-600 hover:bg-indigo-700" onClick={async () => {
            try {
              await ProductsService.applyInterest(product.id, { amount: 10000, term_months: 12, payment_frequency: 'monthly' });
              alert('Interest projection created.');
            } catch (e) {
              alert('Could not create interest projection.');
            }
          }}>
            Apply / Project Interest
          </Button>
        </div>
      </CardContent>
    </motion.div>
  );
};

export default function Marketplace() {
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [filter, setFilter] = useState('investment');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    const res = await ProductsService.list();
    setProducts(res.data || []);
  };
  
  const filteredProducts = products
    .filter(p => filter === 'all' || p.category === filter)
    .filter(p => {
      const q = (searchQuery || '').toLowerCase();
      return !q || p.name?.toLowerCase().includes(q) || p.provider?.toLowerCase().includes(q);
    });

  const categories = ['all', 'savings_high_yield', 'cds', 'credit_card', 'investment', 'retirement_ira', 'insurance', 'loan'];

  const categoryLabel = (cat) => {
    switch (cat) {
      case 'savings_high_yield': return 'High-Yield Savings';
      case 'cds': return 'Certificates of Deposit';
      case 'investment': return 'Investments';
      case 'retirement_ira': return 'Retirement (IRA)';
      case 'credit_card': return 'Credit Cards';
      case 'loan': return 'Loans';
      case 'insurance': return 'Insurance';
      case 'all':
      default: return 'All';
    }
  };

  return (
    <div className="min-h-screen p-6 bg-slate-50">
      <div className="max-w-6xl mx-auto space-y-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <Briefcase className="w-8 h-8 text-indigo-600" />
              <h1 className="text-3xl font-bold text-gray-900">Financial Marketplace</h1>
            </div>
            <p className="text-gray-600">AI-curated financial products tailored to your goals and needs.</p>
          </div>
          <motion.div
            whileHover={{ 
              scale: 1.05
            }}
            transition={{ 
              duration: 0.2,
              ease: "easeInOut"
            }}
            className="cursor-pointer"
          >
            <Badge className="bg-violet-600 text-white px-3 py-1 rounded-full hover:bg-violet-700 transition-all duration-200 focus:outline-none focus:ring-0">⚡ AI Personalized</Badge>
          </motion.div>
        </motion.div>

        {/* Search and Filter Row */}
        <div className="bg-white border rounded-xl p-4">
          <div className="flex items-center gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-700" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder=""
                className="pl-9 bg-gray-100 border-0 focus:border-0 focus:ring-0 focus-visible:ring-0 focus-visible:ring-offset-0 focus:outline-none text-gray-900 placeholder:text-gray-400 rounded-lg"
              />
            </div>
            <div className="w-64">
              <Select value={filter} onValueChange={setFilter}>
                <SelectTrigger className="bg-white border border-gray-200 rounded-lg px-3 py-2 focus:!ring-0 focus:!outline-none">
                  <div className="flex items-center gap-2 w-full">
                    <SelectValue placeholder="All Products" className="truncate" />
                    <ChevronDown className="w-4 h-4 ml-auto text-gray-500" />
                  </div>
                </SelectTrigger>
                <SelectContent className="bg-white">
                  {categories.map((cat) => (
                    <SelectItem key={cat} value={cat} className="py-1.5 text-sm">{categoryLabel(cat)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        
        {selectedProduct ? (
          <ProductSimplifier product={selectedProduct} onBack={() => setSelectedProduct(null)} />
        ) : (
          <>
            {filteredProducts.length === 0 ? (
              <div className="border-2 border-dashed rounded-xl bg-white p-8 min-h-[360px] flex items-center justify-center">
                <div className="text-center text-gray-500">
                  <Store className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                  <div className="text-xl font-semibold text-gray-700 mb-2">No Products Found</div>
                  <div className="text-gray-500">Try adjusting your search or filters to find the perfect financial product.</div>
                </div>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredProducts.map(product => (
                  <ProductCard key={product.id} product={product} onSelect={setSelectedProduct} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
