import { Routes, Route } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import {
  Building2,
  Leaf,
  Wallet,
  ArrowUpRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  ArrowRightCircle,
  ShieldAlert,
  TrendingUp,
  QrCode,
  CreditCard,
  Send
} from 'lucide-react';
import { useCarbonStore } from '@/store/carbonStore';
import { DashboardLayout } from '@/components/DashboardLayout';
import { GlassCard } from '@/components/ui/glass-card';
import { StatCard } from '@/components/StatCard';
import { TransactionList } from '@/components/TransactionList';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CC_PRICE } from '@/types/carbon';
import { api } from '@/services/api';

export const CompanyDashboard = () => {
  return (
    <Routes>
      <Route path="dashboard" element={<CompanyDashboardMain />} />
      <Route path="*" element={<CompanyDashboardMain />} />
    </Routes>
  );
};

const CompanyDashboardMain = () => {
  const { companies, transactions, currentUserId, fetchInitialData, buyCC } = useCarbonStore();
  const [showQRModal, setShowQRModal] = useState(false);
  const [requestAmount, setRequestAmount] = useState('');
  const [isRequesting, setIsRequesting] = useState(false);

  useEffect(() => {
    fetchInitialData();
  }, []);

  // Dynamic user lookup
  const company = (companies || []).find(c => c.id === currentUserId) || (companies && companies[0]) || null;

  if (!company) return <div className="p-20 text-center text-muted-foreground animate-pulse">Establishing Secure Connection...</div>;

  const handleRequestCC = async () => {
    if (!requestAmount || isNaN(Number(requestAmount))) return alert("Enter valid amount");
    try {
      setIsRequesting(true);
      await api.post(`/companies/${company.id}/request-cc`, { amount: Number(requestAmount) });
      await fetchInitialData();
      alert("Request successfully transmitted to Government.");
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsRequesting(false);
    }
  };

  const handlePaymentConfirm = async () => {
    const amountToPay = (company.allocated_cc || 0) * CC_PRICE;
    try {
      await buyCC(company.id, amountToPay, company.allocated_cc);
      setShowQRModal(false);
      alert("Payment Verified! QR Transaction Processed.");
    } catch (err: any) {
      alert(err.message);
    }
  };

  const Header = () => (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex items-center justify-between"
    >
      <div>
        <div className="flex items-center gap-2 mb-1">
          <h1 className="text-3xl font-display font-bold text-foreground">
            {company.name}
          </h1>
          {company.status === 'verified' ? (
            <div className="flex items-center gap-1 bg-success/10 text-success text-[10px] px-2 py-0.5 rounded-full font-bold">
              <CheckCircle2 className="w-3 h-3" /> VERIFIED ENTITY
            </div>
          ) : (
            <div className="flex items-center gap-1 bg-orange-500/10 text-orange-500 text-[10px] px-2 py-0.5 rounded-full font-bold">
              <Clock className="w-3 h-3" /> PENDING VERIFICATION
            </div>
          )}
        </div>
        <p className="text-muted-foreground text-sm">
          Reg: {company.registration_number} • Compliance Year: {company.compliance_year || 2026}
        </p>
      </div>
      <Button variant="outline" className="gap-2 border-primary/20">
        <ShieldCheck className="w-4 h-4" /> ESG Compliance
      </Button>
    </motion.div>
  );

  const Stats = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <StatCard
        title="Allocated CC"
        value={company.allocated_cc || 0}
        subtitle={company.request_status === 'requested' ? "Allocation Pending..." : "Credits assigned by Gov"}
        icon={Leaf}
        variant="primary"
        delay={0}
      />
      <StatCard
        title="Req Limit"
        value={company.requiredCC || 0}
        subtitle="Requested Volume"
        icon={ArrowRightCircle}
        variant="default"
        delay={0.1}
      />
      <StatCard
        title="Available Funds"
        value={`₹${((company.wallet_balance || 0) / 100000).toFixed(2)}L`}
        subtitle="Corporate holding"
        icon={Wallet}
        variant="gold"
        delay={0.2}
      />
      <StatCard
        title="Settlement Rate"
        value={`₹${CC_PRICE}/CC`}
        subtitle="Fixed state tariff"
        icon={TrendingUp}
        variant="secondary"
        delay={0.3}
      />
    </div>
  );

  const ActionSection = () => {
    // 1. If Allocation Needed (Request Phase)
    if (!company.allocated_cc || company.allocated_cc === 0) {
      if (company.request_status === 'requested') {
        return (
          <GlassCard className="p-8 text-center space-y-4 border-primary/30">
            <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center mx-auto animate-pulse">
              <Clock className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-xl font-bold">Request Pending</h3>
            <p className="text-muted-foreground">
              You have requested <strong>{company.requiredCC} CC</strong>.
              Average government processing time is 24 hours.
            </p>
          </GlassCard>
        );
      }
      return (
        <GlassCard className="p-6">
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <Send className="w-5 h-5 text-primary" /> Request Carbon Credits
          </h3>
          <div className="flex gap-4 items-end">
            <div className="flex-1 space-y-2">
              <p className="text-sm text-muted-foreground">Enter Volume (CC)</p>
              <Input
                value={requestAmount}
                onChange={e => setRequestAmount(e.target.value)}
                placeholder="e.g. 1000"
                type="number"
              />
            </div>
            <Button onClick={handleRequestCC} disabled={isRequesting} className="bg-primary hover:bg-primary/90 text-primary-foreground">
              {isRequesting ? 'Sending...' : 'Send Request'}
            </Button>
          </div>
        </GlassCard>
      );
    }

    // 2. Allocation Done - Payment Phase
    if (company.payment_status === 'paid') {
      return (
        <GlassCard className="p-8 text-center space-y-4 border-success/30 bg-success/5">
          <div className="w-16 h-16 rounded-full bg-success/20 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8 text-success" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-success">Compliance Met</h3>
            <p className="text-muted-foreground mt-2">
              Payment of ₹{((company.allocated_cc * CC_PRICE) / 100000).toFixed(2)}L has been settled.
              <br />Credits are active for Year {company.compliance_year || 2026}.
            </p>
          </div>
        </GlassCard>
      );
    }

    // 3. Pending Payment (QR Modal Trigger)
    const amountToPay = company.allocated_cc * CC_PRICE;
    return (
      <GlassCard className="p-8 border-earth-gold/30 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <QrCode className="w-32 h-32" />
        </div>
        <div className="relative z-10">
          <h3 className="text-xl font-bold mb-2 flex items-center gap-2">
            <Wallet className="text-earth-gold" /> Payment Required
          </h3>
          <p className="text-muted-foreground mb-6 max-w-lg">
            Standard Rate: ₹{CC_PRICE}/CC • Government Allocation: {company.allocated_cc} CC
            <br />Please clear the dues to activate your credits.
          </p>
          <div className="flex items-center gap-6">
            <div className="flex flex-col">
              <div className="text-2xl font-mono font-bold text-earth-gold">
                ₹{amountToPay.toLocaleString('en-IN')}
              </div>
              <div className="text-[10px] text-muted-foreground font-mono">
                ({company.allocated_cc} CC × ₹{CC_PRICE})
              </div>
            </div>
            <Button
              onClick={() => setShowQRModal(true)}
              className="bg-earth-gold hover:bg-earth-gold/90 text-black font-bold px-8 shadow-lg shadow-earth-gold/20"
            >
              Pay Now <ArrowUpRight className="ml-2 w-4 h-4" />
            </Button>
          </div>
        </div>
      </GlassCard>
    );
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-12">
        <Header />
        <Stats />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <ActionSection />
            <GlassCard>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-lg">Transaction History</h3>
                <Button variant="ghost" size="sm">View All</Button>
              </div>
              <TransactionList transactions={transactions.filter(t => t.fromEntity === company.name || t.toEntity === company.name)} />
            </GlassCard>
          </div>

          {/* Profile Sidebar */}
          <div className="space-y-6">
            <GlassCard>
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <Building2 className="w-4 h-4" /> Company Details
              </h3>
              <div className="space-y-4 text-sm">
                <div className="flex justify-between py-2 border-b border-border/50">
                  <span className="text-muted-foreground">Legal Name</span>
                  <span className="font-medium">{company.name}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-border/50">
                  <span className="text-muted-foreground">Reg No.</span>
                  <span className="font-medium">{company.registration_number}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-border/50">
                  <span className="text-muted-foreground">Req Status</span>
                  <span className="font-medium capitalize">{company.request_status || 'None'}</span>
                </div>
              </div>
            </GlassCard>
          </div>
        </div>

        {/* QR Payment Modal */}
        {showQRModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <GlassCard className="w-full max-w-sm p-6 text-center shadow-2xl border-earth-gold/50">
              <h3 className="text-xl font-bold mb-2">Secure Payment Gateway</h3>
              <p className="text-xs text-muted-foreground mb-4">Scan using any UPI App</p>

              <div className="w-48 h-48 bg-white mx-auto rounded-xl p-2 mb-6 shadow-inner flex items-center justify-center">
                {/* Simulated QR Pattern */}
                <div className="w-full h-full border-4 border-black border-dashed rounded-lg flex flex-col items-center justify-center text-black">
                  <QrCode className="w-16 h-16 opacity-80" />
                  <span className="text-[10px] font-mono mt-2 font-bold">GOV-UPI-PAY</span>
                </div>
              </div>

              <div className="bg-muted/30 p-3 rounded-lg mb-6">
                <p className="text-sm text-muted-foreground">Amount Payable</p>
                <p className="text-2xl font-bold text-earth-gold">₹{(company.allocated_cc * CC_PRICE).toLocaleString()}</p>
              </div>

              <div className="space-y-3">
                <Button onClick={handlePaymentConfirm} className="w-full bg-success hover:bg-success/90 text-white font-bold h-12">
                  I Have Paid <CheckCircle2 className="ml-2 w-4 h-4" />
                </Button>
                <Button variant="ghost" onClick={() => setShowQRModal(false)} className="w-full text-muted-foreground">
                  Cancel Transaction
                </Button>
              </div>
            </GlassCard>
          </div>
        )}

      </div>
    </DashboardLayout>
  );
};
