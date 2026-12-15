import { useState } from 'react';
import { PhoneCall, ExternalLink, Search, ShieldCheck, AlertTriangle } from 'lucide-react';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import type { ResourceItem } from '../types';

const VERIFIED_RESOURCES: ResourceItem[] = [
  {
    id: 'res-befrienders',
    name: 'Befrienders Kuala Lumpur',
    category: 'emergency',
    description: 'Free, confidential 24-hour emotional support for anyone feeling distressed or overwhelmed.',
    phone: '03-7627 2929',
    website: 'https://www.befrienders.org.my',
    hours: '24 hours daily',
    location: 'Kuala Lumpur (Nationwide hotline)',
    is_emergency: true,
    is_verified: true,
    verified_at: '2026-12-07',
  },
  {
    id: 'res-talian-kasih',
    name: 'Talian Kasih 15999',
    category: 'government',
    description: 'Malaysian Ministry of Women, Family and Community Development 24-hour helpline.',
    phone: '15999',
    website: 'https://www.kpwkm.gov.my',
    hours: '24 hours daily',
    location: 'Nationwide, Malaysia',
    is_emergency: true,
    is_verified: true,
    verified_at: '2026-12-07',
  },
  {
    id: 'res-heal',
    name: 'HEAL Line 15555 (MOH Malaysia)',
    category: 'government',
    description: 'Ministry of Health Malaysia psychosocial support helpline staffed by counseling officers.',
    phone: '15555',
    website: 'https://www.moh.gov.my',
    hours: '8:00 AM – 12:00 AM daily',
    location: 'Nationwide, Malaysia',
    is_emergency: false,
    is_verified: true,
    verified_at: '2026-12-07',
  },
  {
    id: 'res-miasa',
    name: 'MIASA Malaysia (Mental Illness Awareness & Support Association)',
    category: 'organization',
    description: 'Peer support, advocacy, and counseling referrals for mental health.',
    phone: '1-800-18-0066',
    website: 'https://miasa.org.my',
    hours: '24-hour helpline',
    location: 'Petaling Jaya, Selangor',
    is_emergency: false,
    is_verified: true,
    verified_at: '2026-12-07',
  },
  {
    id: 'res-uniten',
    name: 'UNITEN Student Counseling & Wellness',
    category: 'university',
    description: 'Campus counseling and student wellbeing support for Universiti Tenaga Nasional students.',
    phone: null,
    website: 'https://www.uniten.edu.my',
    hours: 'Office hours (Mon–Fri)',
    location: 'Putrajaya & Muadzam Shah Campuses',
    is_emergency: false,
    is_verified: false,
    verified_at: null,
  },
];

const CATEGORIES = ['all', 'emergency', 'government', 'organization', 'university'] as const;

export function Resources() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('all');

  const filtered = VERIFIED_RESOURCES.filter((r) => {
    const matchesCat = category === 'all' || r.category === category;
    const q = search.toLowerCase();
    const matchesSearch =
      !q || r.name.toLowerCase().includes(q) || r.description.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">Malaysian Mental Health Support Directory</h1>
        <p className="text-slate-600 dark:text-slate-400">
          Accessible anytime without login. If you are in immediate danger, please call 999 or go to the nearest hospital.
        </p>
      </div>

      <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
        <div className="text-sm text-rose-900 dark:text-rose-200">
          <strong>Emergency Notice:</strong> MindGuard does not provide emergency intervention. For immediate crisis
          support in Malaysia, call <strong>999</strong>, <strong>Befrienders KL (03-7627 2929)</strong>, or{' '}
          <strong>Talian Kasih (15999)</strong>.
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <Input
            placeholder="Search support services..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <Button
              key={cat}
              size="sm"
              variant={category === cat ? 'default' : 'outline'}
              className="capitalize"
              onClick={() => setCategory(cat)}
            >
              {cat}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {filtered.map((res) => (
          <Card key={res.id} className={res.is_emergency ? 'border-rose-200 dark:border-rose-900' : ''}>
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="text-lg">{res.name}</CardTitle>
                <Badge variant={res.is_verified ? 'secondary' : 'outline'} className="shrink-0">
                  {res.is_verified ? (
                    <span className="flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-teal-600" />
                      Verified {res.verified_at}
                    </span>
                  ) : (
                    'Campus Portal'
                  )}
                </Badge>
              </div>
              <CardDescription className="capitalize">{res.category} • {res.hours}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-slate-700 dark:text-slate-300">{res.description}</p>
              <div className="flex flex-wrap gap-2">
                {res.phone && (
                  <Button asChild size="sm" className="bg-teal-600 hover:bg-teal-700 text-white">
                    <a href={`tel:${res.phone.replace(/[^0-9+]/g, '')}`}>
                      <PhoneCall className="w-3.5 h-3.5 mr-1.5" />
                      Call {res.phone}
                    </a>
                  </Button>
                )}
                {res.website && (
                  <Button asChild size="sm" variant="outline">
                    <a href={res.website} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="w-3.5 h-3.5 mr-1.5" />
                      Website
                    </a>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
