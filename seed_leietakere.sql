-- Leietakere for Sentrumsgården
insert into tenants (name, property_id)
select navn, p.id
from (values
  ('Cetho Eiendom AS'),
  ('Deja Brew AS'),
  ('Destination Lofoten AS'),
  ('Feel24'),
  ('Haki Mote AS'),
  ('Hølla Events'),
  ('Kriminalomsorgen'),
  ('NAV økonomitjeneste'),
  ('Salonge Clarke AS'),
  ('Studio L AS'),
  ('Svolvær kunstforening'),
  ('Vågan bibliotek'),
  ('Vågan Kommune - Familienheten'),
  ('Vågan Kommune - VIO'),
  ('Våganavisa AS')
) as t(navn)
cross join properties p
where p.name = 'Sentrumsgården';

-- Cetho Eiendom AS på alle øvrige eiendommer
insert into tenants (name, property_id)
select 'Cetho Eiendom AS', id
from properties
where name != 'Sentrumsgården';
