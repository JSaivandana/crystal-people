const names = ['Aarav Sharma','Diya Patel','Rohan Verma','Ananya Singh','Vikram Rao','Meera Nair','Kabir Khan','Ishita Gupta','Arjun Mehta','Neha Joshi','Siddharth Iyer','Priya Das','Rahul Mishra','Sneha Kulkarni','Aditya Yadav','Pooja Reddy','Manish Tiwari','Kavya Menon','Harsh Pandey','Tanvi Shah']
export const employees = names.map((name, i) => ({ id: `e${i + 1}`, name, role: 'employee', username: `emp${i + 1}`, password: 'crystal123' }))
export const manager = { id: 'm1', name: 'Team Manager', role: 'manager', username: 'manager', password: 'manager123' }
export const allUsers = [manager, ...employees]
