/*
  # Allow series in the watchlist

  The watchlist only referenced films (film_id, NOT NULL), so series could not
  be saved to "My List". Make film_id nullable, add a nullable series_id, and
  require exactly one of the two. RLS is already scoped by user_id, so it covers
  series rows too.
*/
ALTER TABLE public.watchlist ALTER COLUMN film_id DROP NOT NULL;
ALTER TABLE public.watchlist ADD COLUMN IF NOT EXISTS series_id uuid REFERENCES public.series(id) ON DELETE CASCADE;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'watchlist_one_target') THEN
    ALTER TABLE public.watchlist
      ADD CONSTRAINT watchlist_one_target CHECK (num_nonnulls(film_id, series_id) = 1);
  END IF;
END $$;

-- Prevent duplicate series entries per (user, profile). COALESCE so rows with a
-- null profile_id still collide instead of being treated as distinct.
CREATE UNIQUE INDEX IF NOT EXISTS watchlist_series_uniq
  ON public.watchlist (user_id, COALESCE(profile_id, '00000000-0000-0000-0000-000000000000'::uuid), series_id)
  WHERE series_id IS NOT NULL;
