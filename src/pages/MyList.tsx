import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { Film, Series } from '../types/database';
import FilmCard from '../components/FilmCard';
import { Bookmark, Loader2, Film as FilmIcon, Layers, X } from 'lucide-react';

export default function MyList() {
  const { user } = useAuth();
  const [films, setFilms] = useState<Film[]>([]);
  const [seriesList, setSeriesList] = useState<Series[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) loadList();
    else setLoading(false);
  }, [user]);

  async function loadList() {
    setLoading(true);
    const { data } = await supabase
      .from('watchlist')
      .select('film_id, films(*), series_id, series(*)')
      .eq('user_id', user!.id)
      .order('added_at', { ascending: false });

    const rows = (data ?? []) as unknown as Array<{ films?: Film; series?: Series }>;
    setFilms(rows.map(r => r.films).filter(Boolean) as Film[]);
    setSeriesList(rows.map(r => r.series).filter(Boolean) as Series[]);
    setLoading(false);
  }

  async function removeFromList(film: Film) {
    if (!user) return;
    await supabase.from('watchlist').delete().eq('user_id', user.id).eq('film_id', film.id);
    setFilms(prev => prev.filter(f => f.id !== film.id));
  }

  async function removeSeries(s: Series) {
    if (!user) return;
    await supabase.from('watchlist').delete().eq('user_id', user.id).eq('series_id', s.id);
    setSeriesList(prev => prev.filter(x => x.id !== s.id));
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-6 px-8 text-center">
        <Bookmark size={56} className="text-neutral-700" />
        <h2 className="text-2xl font-bold text-white">Sign in to view your list</h2>
        <p className="text-neutral-400 max-w-sm">Create an account or sign in to save films to your personal watchlist.</p>
        <Link
          to="/auth"
          className="px-8 py-3.5 bg-[#e8a020] hover:bg-[#d4911a] text-black font-bold rounded-full transition-colors"
        >
          Sign In
        </Link>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="animate-spin text-[#e8a020]" size={36} />
      </div>
    );
  }

  return (
    <div className="pt-24 pb-20 px-4 sm:px-8 max-w-[1800px] mx-auto">
      <div className="mb-10">
        <div className="flex items-center gap-3 mb-2">
          <Bookmark size={24} className="text-[#e8a020]" />
          <h1 className="text-3xl sm:text-4xl font-black text-white">My List</h1>
        </div>
        <p className="text-neutral-400">
          {films.length} film{films.length !== 1 ? 's' : ''}
          {seriesList.length > 0 && ` · ${seriesList.length} series`} saved
        </p>
      </div>

      {films.length === 0 && seriesList.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-5 text-center">
          <FilmIcon size={56} className="text-neutral-700" />
          <h3 className="text-xl font-bold text-white">Your list is empty</h3>
          <p className="text-neutral-400 max-w-sm">Browse short films and series and tap the + button to save them here.</p>
          <Link
            to="/browse"
            className="px-8 py-3.5 bg-[#e8a020] hover:bg-[#d4911a] text-black font-bold rounded-full transition-colors"
          >
            Browse Films
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
          {seriesList.map(s => (
            <div key={s.id} className="group relative">
              <Link to={`/series/${s.id}`} className="block">
                <div className="relative overflow-hidden rounded-xl aspect-[2/3] bg-neutral-800 ring-1 ring-white/5">
                  {s.thumbnail_url
                    ? <img src={s.thumbnail_url} alt={s.title} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy" />
                    : <div className="w-full h-full flex items-center justify-center bg-[#1a1a1a]"><Layers size={28} className="text-neutral-600" /></div>
                  }
                  <div className="absolute top-2 left-2 flex items-center gap-1 px-2 py-0.5 bg-[#e8a020]/90 rounded text-[10px] font-bold text-black">
                    <Layers size={9} /> SERIES
                  </div>
                </div>
              </Link>
              <button
                onClick={() => removeSeries(s)}
                title="Remove from list"
                className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/70 hover:bg-black text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
              >
                <X size={14} />
              </button>
              <p className="text-neutral-200 text-sm font-medium mt-2 line-clamp-1">{s.title}</p>
            </div>
          ))}
          {films.map(film => (
            <FilmCard
              key={film.id}
              film={film}
              size="lg"
              inWatchlist={true}
              onToggleWatchlist={removeFromList}
            />
          ))}
        </div>
      )}
    </div>
  );
}
