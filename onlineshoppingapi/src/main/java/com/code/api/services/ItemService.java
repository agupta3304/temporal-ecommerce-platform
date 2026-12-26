package com.code.api.services;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.code.api.customexception.ResourceNotFoundException;
import com.code.api.entity.Item;
import com.code.api.repositories.ItemRepository;

@Service
@Transactional
public class ItemService implements IItemService {
    private final ItemRepository itemRepository;

    public ItemService(ItemRepository itemRepository) {
        this.itemRepository = itemRepository;
    }

    @Override
    public Item add(Item item) {
        item.setItemId(0);
        return itemRepository.save(item);
    }

    @Override
    public Item update(Item item) {
        if (item.getItemId() == 0 || !itemRepository.existsById(item.getItemId())) {
            throw new ResourceNotFoundException("Item not found");
        }
        return itemRepository.save(item);
    }

    @Override
    public String delete(Item item) {
        itemRepository.delete(item);
        return "Item deleted";
    }

    @Override
    public String delete(int id) {
        itemRepository.delete(getById(id));
        return "Item deleted";
    }

    @Override
    @Transactional(readOnly = true)
    public List<Item> getAll() {
        return itemRepository.findAll();
    }

    @Override
    @Transactional(readOnly = true)
    public Item getById(int id) {
        return itemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Item with id " + id + " not found"));
    }
}
