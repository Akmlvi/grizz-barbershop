select id, public, file_size_limit, allowed_mime_types from storage.buckets where id = 'barber-photos';
select policyname, cmd from pg_policies
where schemaname = 'storage' and tablename = 'objects' and policyname like 'barber photos%';