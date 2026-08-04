/*
  # Audience ratings for films

  The FilmDetail star widget already upserts into `film_ratings`, but the table
  never existed, so ratings silently failed and films.avg_rating/rating_count
  stayed 0. Create the table + a trigger that keeps films.avg_rating and
  films.rating_count in sync. Replaces the fake IMDb score with real audience
  ratings.
*/
CREATE TABLE IF NOT EXISTS public.film_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  film_id uuid NOT NULL REFERENCES public.films(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  score int NOT NULL CHECK (score BETWEEN 1 AND 5),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE (film_id, user_id)
);

ALTER TABLE public.film_ratings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "own ratings select" ON public.film_ratings;
CREATE POLICY "own ratings select" ON public.film_ratings FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "own ratings insert" ON public.film_ratings;
CREATE POLICY "own ratings insert" ON public.film_ratings FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "own ratings update" ON public.film_ratings;
CREATE POLICY "own ratings update" ON public.film_ratings FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "own ratings delete" ON public.film_ratings;
CREATE POLICY "own ratings delete" ON public.film_ratings FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Keep films.avg_rating / rating_count in sync with the ratings.
CREATE OR REPLACE FUNCTION public.recompute_film_rating()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE fid uuid;
BEGIN
  fid := COALESCE(NEW.film_id, OLD.film_id);
  UPDATE public.films f SET
    avg_rating   = COALESCE((SELECT avg(score) FROM public.film_ratings WHERE film_id = fid), 0),
    rating_count = (SELECT count(*) FROM public.film_ratings WHERE film_id = fid)
  WHERE f.id = fid;
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS trg_film_rating ON public.film_ratings;
CREATE TRIGGER trg_film_rating
  AFTER INSERT OR UPDATE OR DELETE ON public.film_ratings
  FOR EACH ROW EXECUTE FUNCTION public.recompute_film_rating();
