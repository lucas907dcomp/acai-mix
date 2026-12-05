-- O garçom (staff) lê o cardápio da própria loja mesmo com o delivery desligado.
CREATE POLICY "delivery_menu_staff_read" ON delivery_menu FOR SELECT TO authenticated
  USING (location_id = get_my_location_id());
