package com.konark.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import java.util.Arrays;
import java.util.Collections;
import java.util.Optional;

import org.junit.jupiter.api.Test;

import com.konark.entity.ProductOrderEntity;
import com.konark.entity.ProductOrderItemEntity;
import com.konark.model.ProductItemModel;
import com.konark.model.ProductOrderModel;
import com.konark.repository.ProductOrderRepository;
import com.konark.repository.StoreRepository;
import com.konark.repository.VendorRepository;

class ProductOrderServiceDraftTest {
	@Test
	void reusesExistingLinesAndRemovesOnlyMissingLines() {
		ProductOrderService service = new ProductOrderService();
		service.productOrderRepository = mock(ProductOrderRepository.class);
		ProductOrderEntity order = new ProductOrderEntity();
		order.setOrderID(1L);
		order.setCreatedBy("user");
		order.setOrderStatus("DRAFT");
		order.setStoreID("store");
		order.setVendorNumber("vendor");
		ProductOrderItemEntity kept = item(order, "one");
		ProductOrderItemEntity removed = item(order, "two");
		order.getProductOrderItems().addAll(Arrays.asList(kept, removed));
		when(service.productOrderRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(order));
		ProductOrderModel model = new ProductOrderModel();
		model.setProductOrderID("1");
		model.setStoreID("store");
		model.setVendorNumber("vendor");
		ProductItemModel updated = modelItem("one", "3");
		ProductItemModel added = modelItem("three", "1");
		model.setProductItems(Arrays.asList(updated, added));
		service.saveDraftProductOrder(model, "user");
		assertEquals(2, order.getProductOrderItems().size());
		assertSame(kept, order.getProductOrderItems().get(0));
		assertEquals("3", kept.getQuantityOrdered());
		assertFalse(order.getProductOrderItems().contains(removed));
		assertSame(order, order.getProductOrderItems().get(1).getProductOrderEntity());
	}

	@Test
	void listingBatchesNameLookups() {
		ProductOrderService service = new ProductOrderService();
		service.productOrderRepository = mock(ProductOrderRepository.class);
		service.storeRepository = mock(StoreRepository.class);
		service.vendorRepository = mock(VendorRepository.class);
		ProductOrderEntity order = new ProductOrderEntity();
		order.setOrderID(1L);
		order.setStoreID("store");
		order.setVendorNumber("vendor");
		when(service.productOrderRepository.findByCreatedByAndOrderStatusOrderByOrderDateDesc("user", "DRAFT"))
				.thenReturn(Collections.singletonList(order));
		when(service.storeRepository.findAllById(anyIterable())).thenReturn(Collections.emptyList());
		when(service.vendorRepository.findAllById(anyIterable())).thenReturn(Collections.emptyList());
		assertEquals(1, service.getDrafts("user").size());
		verify(service.storeRepository).findAllById(anyIterable());
		verify(service.vendorRepository).findAllById(anyIterable());
		verify(service.storeRepository, never()).findById(anyString());
	}

	private static ProductOrderItemEntity item(ProductOrderEntity order, String number) {
		ProductOrderItemEntity item = new ProductOrderItemEntity();
		item.setItemNumber(number);
		item.setProductOrderEntity(order);
		return item;
	}

	private static ProductItemModel modelItem(String number, String quantity) {
		ProductItemModel item = new ProductItemModel();
		item.setItemNumber(number);
		item.setQuantityOrdered(quantity);
		return item;
	}
}
