import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, MapPin } from 'lucide-react';
import { supabase } from '@/services/supabase/client.js';
import Card from '@/components/ui/Card.jsx';
import Button from '@/components/ui/Button.jsx';
import { initials } from '@/utils/availability.js';
import { getCurrentPosition, geocodeAll, haversineDistanceKm } from '@/utils/geo.js';
import '@/styles/client/barber-directory.css';

function defaultSort(a, b) {
  const ratingA = a.avg_rating ?? -1;
  const ratingB = b.avg_rating ?? -1;
  if (ratingB !== ratingA) return ratingB - ratingA;
  const countA = a.review_count ?? 0;
  const countB = b.review_count ?? 0;
  if (countB !== countA) return countB - countA;
  return a.business_name.localeCompare(b.business_name);
}

function BarberDirectoryPage() {
  const [barbers, setBarbers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const [distances, setDistances] = useState(null);
  const [isFindingNearby, setIsFindingNearby] = useState(false);
  const [geoError, setGeoError] = useState('');

  useEffect(() => {
    Promise.all([
      supabase
        .from('barber_profiles')
        .select('id, business_name, category, bio, address, avatar_url')
        .order('business_name'),
      supabase.from('barber_public_ratings').select('*'),
    ])
      .then(([shopsRes, ratingsRes]) => {
        const ratingsById = new Map((ratingsRes.data ?? []).map((r) => [r.barber_profile_id, r]));
        const merged = (shopsRes.data ?? []).map((shop) => ({
          ...shop,
          avg_rating: ratingsById.get(shop.id)?.avg_rating ?? null,
          review_count: ratingsById.get(shop.id)?.review_count ?? 0,
        }));
        setBarbers(merged);
      })
      .finally(() => setIsLoading(false));
  }, []);

  async function handleFindNearby() {
    setGeoError('');
    setIsFindingNearby(true);
    try {
      const origin = await getCurrentPosition();
      const coordsById = await geocodeAll(barbers.map((b) => ({ id: b.id, address: b.address })));
      const nextDistances = new Map();
      for (const [id, coords] of coordsById) {
        if (coords) nextDistances.set(id, haversineDistanceKm(origin, coords));
      }
      setDistances(nextDistances);
    } catch {
      setGeoError('Could not determine your location — check your browser permissions and try again.');
    } finally {
      setIsFindingNearby(false);
    }
  }

  const sortedBarbers = useMemo(() => {
    if (!distances) return [...barbers].sort(defaultSort);
    return [...barbers].sort((a, b) => {
      const distA = distances.get(a.id);
      const distB = distances.get(b.id);
      if (distA == null && distB == null) return defaultSort(a, b);
      if (distA == null) return 1;
      if (distB == null) return -1;
      return distA - distB;
    });
  }, [barbers, distances]);

  return (
    <div className="barber-directory">
      <title>Find a Barber — BookSlot</title>

      <Link to="/" className="back-arrow">
        <ArrowLeft size={18} aria-hidden="true" />
        Back to home
      </Link>

      <div className="barber-directory__header">
        <h1 className="barber-directory__title">Find a Barber</h1>
        <p className="barber-directory__subtitle barber-directory__subtitle--tagline">Pick a shop. Check times. Book.</p>
      </div>

      <div className="barber-directory__toolbar">
        <Button type="button" variant="secondary" size="md" onClick={handleFindNearby} disabled={isFindingNearby}>
          <MapPin size={16} aria-hidden="true" />
          {isFindingNearby ? 'Finding shops near you…' : 'Find shops near me'}
        </Button>
        {distances && !isFindingNearby && (
          <span className="barber-directory__subtitle">Sorted by distance</span>
        )}
      </div>
      {geoError && <p className="empty-state" style={{ textAlign: 'left' }}>{geoError}</p>}

      {!isLoading && barbers.length === 0 && (
        <p className="barber-directory__subtitle">No barbers are listed yet — check back soon.</p>
      )}

      <div className="barber-directory__grid">
        {sortedBarbers.map((barber) => {
          const distance = distances?.get(barber.id);
          return (
            <Link key={barber.id} to={`/client/barbers/${barber.id}`} className="barber-card-link">
              <Card interactive>
                {barber.avatar_url ? (
                  <img className="barber-card__avatar" src={barber.avatar_url} alt={barber.business_name} />
                ) : (
                  <span className="barber-card__avatar barber-card__avatar--fallback" aria-hidden="true">
                    {initials(barber.business_name)}
                  </span>
                )}
                <div className="barber-card__name">{barber.business_name}</div>
                {barber.category && <span className="barber-card__category">{barber.category}</span>}
                {barber.bio && <p className="barber-card__bio">{barber.bio}</p>}
                <div className="barber-card__meta">
                  {barber.avg_rating != null && (
                    <span className="barber-card__rating">★ {barber.avg_rating} ({barber.review_count})</span>
                  )}
                  {distance != null && <span>~{distance.toFixed(1)} km away</span>}
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export default BarberDirectoryPage;
