package com.code.api.repositories;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.code.api.entity.Users;

@Repository
public interface UserRepository extends JpaRepository<Users, Integer> {
		
	//method
	Optional<Users>  findByEmailid(String emailid);
}
