Feature: Campus Resource Reservation Engine

  Scenario: Student successfully reserves an available study room
    Given a student is on the CampusHub home page
    When they filter resources by type "Study rooms"
    And they select "Study Room 302"
    And they submit a reservation for tomorrow from "10:00" to "11:00"
    Then they should see a "Reservation created." success message
    And the reservation should appear in their "My bookings" list

  Scenario: Student receives conflict alert on double-booking
    Given a resource "3D Printer A" is already reserved tomorrow from "14:00" to "15:00"
    When another student attempts to reserve "3D Printer A" for that same window
    Then the system should display a conflict alert "This resource is already reserved for the selected time window"
    And the reservation request should not be created
