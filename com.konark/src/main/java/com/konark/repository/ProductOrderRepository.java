package com.konark.repository;

import java.util.List;
import java.util.Optional;
import javax.persistence.LockModeType;

import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.CrudRepository;
import org.springframework.data.repository.query.Param;

import com.konark.entity.ProductOrderEntity;

public interface ProductOrderRepository extends CrudRepository<ProductOrderEntity, Long>  {

	List<ProductOrderEntity> findByCreatedByAndOrderStatusOrderByOrderDateDesc(String createdBy, String orderStatus);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select o from ProductOrderEntity o where o.orderID = :id")
	Optional<ProductOrderEntity> findByIdForUpdate(@Param("id") Long id);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	Optional<ProductOrderEntity> findFirstByCreatedByAndStoreIDAndVendorNumberAndOrderStatusOrderByOrderDateDesc(
			String createdBy, String storeID, String vendorNumber, String orderStatus);

	@Query(value = "SELECT item.ItemNum, SUM(TRY_CONVERT(decimal(18,4), item.QtyOrdered)) AS RecentlyOrdered "
			+ "FROM SW_ProductOrderItems item "
			+ "JOIN SW_ProductOrders orders ON orders.OrderID = item.OrderID "
			+ "WHERE orders.Store_ID = :storeId AND orders.OrderStatus = 'COMMITTED' "
			+ "AND orders.OrderDate >= DATEADD(DAY, -30, GETDATE()) "
			+ "GROUP BY item.ItemNum", nativeQuery = true)
	List<Object[]> findRecentlyOrderedQuantitiesByStore(@Param("storeId") String storeId);

}
