insert into public.app_config (key, value) values
  ('ai_http_url', 'https://GANTI-DENGAN-ALAMAT-TUNNEL.trycloudflare.com'),
  ('ai_ws_url',   'wss://GANTI-DENGAN-ALAMAT-TUNNEL.trycloudflare.com')
on conflict (key) do nothing;
