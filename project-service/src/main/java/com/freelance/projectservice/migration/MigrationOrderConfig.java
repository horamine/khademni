package com.freelance.projectservice.migration;

import jakarta.persistence.EntityManagerFactory;
import org.springframework.beans.factory.BeanFactoryUtils;
import org.springframework.beans.factory.config.BeanDefinition;
import org.springframework.beans.factory.config.BeanFactoryPostProcessor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.orm.jpa.AbstractEntityManagerFactoryBean;

import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.Set;

/**
 * Makes Hibernate (the EntityManagerFactory) start after the schema migration,
 * the same way Spring Boot orders Flyway before JPA.
 */
@Configuration
public class MigrationOrderConfig {

    @Bean
    public static BeanFactoryPostProcessor entityManagerFactoryAfterSchemaMigration() {
        return beanFactory -> {
            Set<String> names = new LinkedHashSet<>();
            for (Class<?> type : new Class<?>[] {EntityManagerFactory.class, AbstractEntityManagerFactoryBean.class}) {
                for (String name : beanFactory.getBeanNamesForType(type, true, false)) {
                    names.add(BeanFactoryUtils.transformedBeanName(name));
                }
            }
            for (String name : names) {
                if (!beanFactory.containsBeanDefinition(name)) {
                    continue;
                }
                BeanDefinition definition = beanFactory.getBeanDefinition(name);
                Set<String> dependsOn = new LinkedHashSet<>();
                if (definition.getDependsOn() != null) {
                    dependsOn.addAll(Arrays.asList(definition.getDependsOn()));
                }
                dependsOn.add(ProjectClientIdSchemaMigration.BEAN_NAME);
                dependsOn.add(NotificationTypeCheckMigration.BEAN_NAME);
                dependsOn.add(DirectConversationMigration.BEAN_NAME);
                definition.setDependsOn(dependsOn.toArray(String[]::new));
            }
        };
    }
}
