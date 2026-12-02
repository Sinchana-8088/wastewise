
package com.wastewise.user;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface UserRepository
        extends JpaRepository<User, Long> {

    boolean existsByEmail(String email);

    boolean existsByPhone(String phone);

    boolean existsByEmailAndUserIdNot(
            String email, Long userId);

    boolean existsByPhoneAndUserIdNot(
            String phone, Long userId);
}
