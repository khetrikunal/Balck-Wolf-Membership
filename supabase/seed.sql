-- BLACK WOLF seed data (starter catalogue; editable from the admin dashboard)
insert into public.categories (name, slug, sort_order) values
  ('T-Shirts', 't-shirts', 1),
  ('Track Pants', 'track-pants', 2),
  ('Hoodies', 'hoodies', 3),
  ('Oversized T-Shirts', 'oversized-t-shirts', 4)
on conflict (slug) do nothing;

insert into public.membership_plans (name, description, price, duration, duration_unit, benefits, status) values
  ('Black Wolf Membership', 'One year of member pricing and exclusive perks.', 149, 1, 'years',
    '["Exclusive member prices on every product","Early access to new drops","Digital membership card","Priority support"]', 'active')
on conflict do nothing;

insert into public.site_settings (key, value) values
  ('shipping', '{"flat_rate": 80, "free_above": 1999}'),
  ('contact', '{"email": "support@blackwolf.example", "phone": "", "address": ""}'),
  ('hero', '{"headline": "BLACK WOLF", "subheadline": "Premium streetwear. Made to stand apart."}')
on conflict (key) do nothing;

-- Products, prices, sizes and images are intentionally NOT seeded:
-- add them in Admin → Products so nothing is hardcoded.

-- First super admin (run AFTER the owner has registered through the site):
-- insert into public.user_roles (user_id, role)
-- select id, 'super_admin' from auth.users where email = 'owner@example.com';
