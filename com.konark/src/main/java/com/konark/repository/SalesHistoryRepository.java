package com.konark.repository;

import java.util.List;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.CrudRepository;
import org.springframework.data.repository.query.Param;

import com.konark.entity.InvoiceItemizedEntity;

public interface SalesHistoryRepository extends CrudRepository<InvoiceItemizedEntity, String>  {

	
	@Query(value = """
			WITH itemKeys AS (
			  -- The product grid can contain either the canonical item number or
			  -- a POS alternate SKU.  Resolve both directions through the
			  -- store-specific Inventory_SKUs crosswalk before touching invoices.
			  SELECT LTRIM(RTRIM(:itemNumber)) AS ItemNum
			  UNION
			  SELECT LTRIM(RTRIM(sku.ItemNum))
			  FROM Inventory_SKUs sku
			  WHERE sku.Store_ID IN (LTRIM(RTRIM(:storeID)), '9999')
			    AND sku.AltSKU = LTRIM(RTRIM(:itemNumber))
			  UNION
			  SELECT LTRIM(RTRIM(sku.AltSKU))
			  FROM Inventory_SKUs sku
			  WHERE sku.Store_ID IN (LTRIM(RTRIM(:storeID)), '9999')
			    AND sku.ItemNum = LTRIM(RTRIM(:itemNumber))
			),
			inv AS (
			  SELECT TOP 1 inventory.ItemNum, inventory.ItemName
			  FROM vw_AllInventory inventory
			  WHERE inventory.Store_ID = LTRIM(RTRIM(:storeID))
			    AND inventory.ItemNum IN (SELECT ItemNum FROM itemKeys)
			)
			SELECT COALESCE(MAX(inv.ItemNum), :itemNumber) AS ItemNum,
			       COALESCE(MAX(inv.ItemName), NULLIF(NULLIF(LTRIM(RTRIM(MAX(invoice.DiffItemName))), ''), :itemNumber), 'NO SALE') AS ITEMNAME,
			       SUM(CASE WHEN invoice.ModifiedDate >= DATEADD(DAY, -7, GETDATE()) THEN invoice.Quantity ELSE 0 END) AS seven,
			       SUM(CASE WHEN invoice.ModifiedDate >= DATEADD(DAY, -15, GETDATE()) THEN invoice.Quantity ELSE 0 END) AS fifteen,
			       SUM(invoice.Quantity) AS thirty
			FROM (SELECT 1 AS anchor) base
			LEFT JOIN inv ON 1=1
			LEFT JOIN vw_AllInvoiceItemized invoice
			  ON invoice.Store_ID = LTRIM(RTRIM(:storeID))
			 AND invoice.ItemNum IN (SELECT ItemNum FROM itemKeys)
			 AND invoice.ModifiedDate >= DATEADD(DAY, -30, GETDATE())
			 AND invoice.ModifiedDate <= GETDATE()
			""", nativeQuery = true)
	List<Object[]> findSalesHistoryByItemNumberAndStore(@Param("itemNumber") String itemNumber, @Param("storeID") String storeID);

	@Query(value = "  SELECT CAST(ModifiedDate AS DATE) as DateField, SUM(PricePer*Quantity) as SaleAmount \r\n"
			+ "	  FROM vw_AllInvoiceItemized where Store_ID = LTRIM(RTRIM(:storeID)) \r\n"
			+ "	  GROUP BY CAST(ModifiedDate AS DATE) order by DateField desc", nativeQuery = true)
	List<Object[]> getTotalSaleByStoreID(@Param("storeID") String storeID);
}
