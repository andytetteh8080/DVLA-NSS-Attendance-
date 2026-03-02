import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({

  departments: defineTable({
    name: v.string(), 
  }).index("by_name", ["name"]),

  employees: defineTable({
    staffId: v.string(),     
    name: v.string(),
    email: v.string(),
    phone: v.string(),
    departmentName: v.string(),
    status: v.union(v.literal("Active"), v.literal("Inactive")),
    avatar: v.string(),  
    qrToken: v.string(),    
    dateAdded: v.string(),   
  })
    .index("by_email", ["email"])
    .index("by_qrToken", ["qrToken"])
    .index("by_staffId", ["staffId"])
    .index("by_departmentName", ["departmentName"])
    .index("by_status", ["status"]),

  attendanceLogs: defineTable({
    employeeId: v.id("employees"),
    date: v.string(),         
    checkIn: v.string(),    
    status: v.union(
      v.literal("Present"),
      v.literal("Late"),
      v.literal("Absent")
    ),
    ipAddress: v.string(),
    device: v.string(),     
  })
    .index("by_date", ["date"])
    .index("by_employeeId", ["employeeId"])
    .index("by_date_and_employee", ["date", "employeeId"]),
 

  auditLogs: defineTable({
    timestamp: v.number(),    
    actor: v.string(),      
    action: v.string(),
    type: v.union(
      v.literal("Auth"),
      v.literal("Attendance"),
      v.literal("Data"),
      v.literal("Settings")
    ),
    level: v.union(
      v.literal("Info"),
      v.literal("Warning"),
      v.literal("Critical")
    ),
    ipAddress: v.string(),
    status: v.union(v.literal("Success"), v.literal("Blocked")),
    detail: v.string(),
  })
    .index("by_timestamp", ["timestamp"])
    .index("by_type", ["type"])
    .index("by_level", ["level"]),
 

  notifications: defineTable({
    title: v.string(),
    description: v.string(),
    timestamp: v.number(),   
    level: v.union(
      v.literal("Info"),
      v.literal("Warning"),
      v.literal("Critical")
    ),
    read: v.boolean(),
  })
    .index("by_timestamp", ["timestamp"])
    .index("by_read", ["read"]),


  settings: defineTable({
    key: v.string(),          
    value: v.any(),         
    category: v.union(
      v.literal("Notifications"),
      v.literal("Security"),
      v.literal("Attendance"),
      v.literal("Org")
    ),
  }).index("by_key", ["key"]),
});
