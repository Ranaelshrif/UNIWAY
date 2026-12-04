-- Migration 09: تفكيك الصفوف المدموجة (صف = مادتين بموعدَين) + عمود مرجع المصدر
alter table public.schedules add column if not exists source_schedule_id text;

create or replace function public.split_merged_schedule(p_source_id text, p_split jsonb)
returns text
language plpgsql
security definer
set search_path = public
as $fn$
declare src public.schedules%ROWTYPE; newid text;
begin
  select * into src from public.schedules where id = p_source_id;
  if not found then return null; end if;

  -- 1) تعديل الصف الأصلي: مادة + وقت المادة الأولى (من المصدر النصي للحصة الأولى)
  update public.schedules
     set subject_name = coalesce(p_split->>'keep_subject', subject_name),
         starts_at    = coalesce((p_split->>'keep_start')::time, starts_at),
         ends_at      = coalesce((p_split->>'keep_end')::time, ends_at),
         notes        = case
             when p_split->>'keep_note' is not null then p_split->>'keep_note'
             else notes end
   where id = p_source_id;

  -- 2) إنشاء صف مستقل للمادة الثانية بنسخ كل بيانات المصدر
  if p_split->>'new_subject' is not null then
    newid := coalesce(p_split->>'new_id', 'SPL-' || md5(p_source_id || coalesce(p_split->>'new_subject',''))::text);
    insert into public.schedules (
      id, academic_level, level_rank, academic_level_raw, department, session_type, subject_name,
      instructor_name, day_of_week, starts_at, ends_at, building_id, floor_id, room_id,
      building_label_raw, floor_label_raw, room_label_raw, delivery_mode, status, notes,
      branch, official_department, section, source_schedule_id
    ) values (
      newid, src.academic_level, src.level_rank, src.academic_level_raw, src.department, src.session_type,
      p_split->>'new_subject', src.instructor_name, src.day_of_week,
      (p_split->>'new_start')::time, (p_split->>'new_end')::time,
      src.building_id, src.floor_id, src.room_id,
      src.building_label_raw, src.floor_label_raw, src.room_label_raw,
      src.delivery_mode, src.status,
      (p_split->>'new_note')::text, src.branch, src.official_department, src.section,
      p_source_id
    ) on conflict (id) do nothing;
  end if;
  return newid;
end;
$fn$;

revoke all on function public.split_merged_schedule(text, jsonb) from public;
grant execute on function public.split_merged_schedule(text, jsonb) to anon, authenticated;
