import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import {
  Leaf,
  Wallet,
  Wheat,
  TrendingUp,
  Calendar,
  ShieldAlert,
  CheckCircle2,
  ArrowUpRight
} from 'lucide-react';
import { useCarbonStore } from '@/store/carbonStore';
import { DashboardLayout } from '@/components/DashboardLayout';
import { GlassCard } from '@/components/ui/glass-card';
import { StatCard } from '@/components/StatCard';
import { TransactionList } from '@/components/TransactionList';
import { CROP_CC_PER_ACRE, CC_PRICE, CropType } from '@/types/carbon';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useLocation } from 'react-router-dom';

export const FarmerDashboard = () => {
  const { farmers, transactions, ccArchives, currentUserId, logMonth, raiseDisasterRelief, fetchInitialData } = useCarbonStore();
  const [lMonth, setLMonth] = useState<string>('');
  const [lYear, setLYear] = useState<string>('2026'); // Default to 2026 as requested
  const [lCrop, setLCrop] = useState<string>('wheat');
  const [showDisasterModal, setShowDisasterModal] = useState(false);
  const [disasterDesc, setDisasterDesc] = useState('');

  useEffect(() => {
    fetchInitialData();
  }, []);

  // Dynamic user lookup
  const farmer = (farmers || []).find(f => f.id === currentUserId) || (farmers && farmers[0]) || null;

  if (!farmer) return <div className="p-20 text-center">Loading Farmer Data...</div>;

  // VERIFICATION CHECK
  if (farmer.status === 'pending') {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-6 max-w-2xl mx-auto text-center">
          <div className="w-20 h-20 rounded-full bg-earth-gold/20 flex items-center justify-center animate-pulse">
            <ShieldAlert className="w-10 h-10 text-earth-gold" />
          </div>
          <h1 className="text-3xl font-display font-bold">Verification In Progress</h1>
          <p className="text-muted-foreground">
            Your account for <strong>{farmer.name}</strong> has been created.
            The Government is currently validating your land record (ID: {farmer.landId}).
            Once verified, you will be able to log your monthly crops and earn Carbon Credits.
          </p>
          <div className="pt-6">
            <Button disabled variant="outline" className="opacity-50">Log Monthly Progress (Locked)</Button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const filteredTransactions = (transactions || []).filter(
    t => t.fromEntity === farmer.name || t.toEntity === farmer.name
  );

  const activeYearCC = (farmer.totalCCGenerated || 0) - (ccArchives || []).reduce((sum, a) => sum + (a.cc_produced || 0), 0);

  const handleManualLog = async () => {
    if (!lMonth) return alert("Please select a month");
    try {
      await logMonth(farmer.id, {
        month: Number(lMonth),
        year: Number(lYear),
        crop: lCrop
      });
      alert(`Successfully logged ${lCrop} for Month ${lMonth}. Credits transmitted to Government.`);
    } catch (err: any) { alert(err.message); }
  };

  const handleDisasterSubmit = async () => {
    if (!disasterDesc) return alert("Please specify the calamity details");
    try {
      await raiseDisasterRelief(farmer.id, disasterDesc);
      alert("Disaster relief application submitted to Government.");
      setShowDisasterModal(false);
    } catch (err: any) { alert(err.message); }
  };

  const Header = () => (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center justify-between"
    >
      <div>
        <div className="flex items-center gap-2 mb-1">
          <h1 className="text-3xl font-display font-bold text-foreground">
            Welcome, {farmer.name}
          </h1>
          <div className="flex items-center gap-1 bg-success/10 text-success text-[10px] px-2 py-0.5 rounded-full font-bold">
            <CheckCircle2 className="w-3 h-3" /> VERIFIED
          </div>
        </div>
        <p className="text-muted-foreground mt-1 text-sm">
          Land ID: {farmer.landId} • {farmer.landSize} acres • Sowing Year: {farmer.sowingYear || 2026}
        </p>
      </div>
      <div className="flex gap-4">
        <Button
          onClick={() => setShowDisasterModal(true)}
          variant="outline"
          className="border-destructive/50 text-destructive hover:bg-destructive/10"
          disabled={farmer.disaster_status === 'pending'}
        >
          {farmer.disaster_status === 'pending' ? 'Relief Pending...' : 'Raise Calamity Request'}
        </Button>
        <div className="glass-panel px-4 py-2">
          <p className="text-xs text-muted-foreground">Current Crop</p>
          <p className="font-semibold text-primary capitalize">{farmer.currentCrop}</p>
        </div>
      </div>
    </motion.div>
  );

  const Stats = () => {
    const loanTotal = (transactions || [])
      .filter(t => t.type === 'emergency_loan' && (t.toEntity === farmer.name || t.fromEntity === farmer.name))
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="group relative">
          <StatCard
            title="Total CC Generated"
            value={(farmer.totalCCGenerated || 0).toFixed(2)}
            subtitle="Life Cycle Volume"
            icon={Leaf}
            variant="primary"
            delay={0}
          />
        </div>
        <StatCard
          title="Money from Government"
          value={`₹${(farmer.wallet_balance || 0).toLocaleString()}`}
          subtitle="Interest & Relief Settlements"
          icon={Wallet}
          variant="gold"
          delay={0.1}
        />
        <StatCard
          title="Loan Money"
          value={`₹${(loanTotal / 1000).toFixed(1)}K`}
          subtitle="Disbursed Emergency Funds"
          icon={TrendingUp}
          variant="secondary"
          delay={0.2}
        />
      </div>
    );
  };

  const YearlySummaries = () => {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
        <GlassCard className="flex items-center justify-between p-6">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-widest">Year {farmer.sowingYear || 2026} Summary</p>
            <h4 className="text-2xl font-bold mt-1 text-primary">{(activeYearCC || 0).toFixed(2)} CC</h4>
            <div className="flex items-center gap-1.5 text-[10px] text-success font-medium mt-1">
              <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
              ACTIVE CYCLE
            </div>
          </div>
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
            <TrendingUp className="text-primary w-6 h-6" />
          </div>
        </GlassCard>

        {(ccArchives || []).map((archive) => (
          <GlassCard
            key={archive.id}
            className="flex items-center justify-between p-6 border-earth-gold/20 group hover:border-earth-gold transition-all"
          >
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-widest">{archive.year} CC Archive</p>
              <h4 className="text-2xl font-bold mt-1 text-earth-gold">{(archive.cc_produced || 0).toFixed(2)} CC</h4>
              <p className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1">
                {archive.payout_amount > 0 ? (
                  <>
                    <CheckCircle2 className="w-3 h-3 text-success" />
                    Settled: ₹{archive.payout_amount.toLocaleString()}
                    {archive.interest_amount > 0 && ` + ₹${archive.interest_amount.toLocaleString()} (Bonus)`}
                  </>
                ) : (
                  <>
                    <ShieldAlert className="w-3 h-3 text-orange-500" />
                    <span className="text-orange-500 font-medium">Payment Pending</span>
                  </>
                )}
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-earth-gold/10 flex items-center justify-center">
              <ArrowUpRight className="text-earth-gold w-6 h-6" />
            </div>
          </GlassCard>
        ))}
      </div>
    );
  };

  const CropManagement = () => (
    <GlassCard className="p-8 max-w-md" delay={0.1}>
      <h3 className="font-display font-semibold text-lg mb-2 text-primary flex items-center gap-2">
        <Calendar className="w-5 h-5" /> Log Monthly Entry
      </h3>
      <p className="text-sm text-muted-foreground mb-6">
        Manual submission for credit generation
      </p>
      <div className="space-y-4">
        {farmer.december_logged ? (
          <div className="text-center py-6">
            <div className="w-12 h-12 rounded-full bg-success/20 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-6 h-6 text-success" />
            </div>
            <h4 className="font-bold text-success">Year Complete</h4>
            <p className="text-sm text-muted-foreground mt-1">
              You have logged December for {farmer.sowingYear || lYear}.
              <br />
              Settlement is pending/completed.
              <br />
              <span className="text-xs italic">Log for new year will unlock after payout.</span>
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Select Year</Label>
                <Select value={lYear} onValueChange={setLYear}>
                  <SelectTrigger className="bg-muted/30">
                    <SelectValue placeholder="Year" />
                  </SelectTrigger>
                  <SelectContent>
                    {['2024', '2025', '2026', '2027'].map(y => (
                      <SelectItem key={y} value={y}>{y}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Select Month</Label>
                <Select value={lMonth} onValueChange={setLMonth}>
                  <SelectTrigger className="bg-muted/30">
                    <SelectValue placeholder="Month" />
                  </SelectTrigger>
                  <SelectContent>
                    {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m, i) => (
                      <SelectItem key={m} value={String(i + 1)}>{m}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Monthly Crop</Label>
              <Select value={lCrop} onValueChange={setLCrop}>
                <SelectTrigger className="bg-muted/30">
                  <SelectValue placeholder="Crop Name" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(CROP_CC_PER_ACRE).map(([crop, rate]) => (
                    <SelectItem key={crop} value={crop} className="capitalize">
                      {crop} ({rate} CC/yr)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="p-3 bg-muted/20 rounded-lg border border-border/50 text-center">
              <p className="text-xs text-muted-foreground mb-1">Estimated Auto-Calculation</p>
              <p className="text-xl font-bold text-primary">
                {lCrop ? (CROP_CC_PER_ACRE[lCrop as CropType] / 12).toFixed(2) : '0.00'} CC
              </p>
              <p className="text-[10px] text-muted-foreground">(Based on strict table rates)</p>
            </div>

            <Button onClick={handleManualLog} className="w-full h-11 gradient-primary font-bold shadow-lg shadow-primary/20">Submit Entry</Button>
            <p className="text-[10px] text-muted-foreground text-center italic mt-2">
              * Notice: Entry will automatically credit all preceding unlogged months for {lYear}.
            </p>
          </>
        )}
      </div>
    </GlassCard>
  );

  const WalletView = () => (
    <GlassCard className="flex flex-col h-full" delay={0.1}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display font-semibold text-lg flex items-center gap-2">
          <Wallet className="w-5 h-5 text-earth-gold" /> Payment History
        </h3>
        <span className="text-[10px] bg-earth-gold/10 text-earth-gold px-2 py-0.5 rounded-full font-bold">LATEST UPDATED</span>
      </div>
      <TransactionList transactions={filteredTransactions} maxItems={15} hideGeneration={true} />
    </GlassCard>
  );

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-12">
        <Header />
        <Stats />
        <YearlySummaries />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <CropManagement />
          <WalletView />
        </div>
      </div>

      {/* Disaster Modal */}
      {showDisasterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <GlassCard className="w-full max-w-md p-6">
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-destructive">
              <ShieldAlert /> Report Calamity
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              Submit a request for crop failure compensation. This will pause your CC generation until resolved.
            </p>
            <Input
              value={disasterDesc}
              onChange={e => setDisasterDesc(e.target.value)}
              placeholder="Describe the disaster (e.g. Drought, Flood)"
              className="mb-4"
            />
            <div className="flex justify-end gap-3">
              <Button variant="ghost" onClick={() => setShowDisasterModal(false)}>Cancel</Button>
              <Button variant="destructive" onClick={handleDisasterSubmit}>Submit Request</Button>
            </div>
          </GlassCard>
        </div>
      )}
    </DashboardLayout>
  );
};
