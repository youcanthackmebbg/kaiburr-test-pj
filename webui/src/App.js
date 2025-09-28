import React, { useEffect, useState } from "react";
import {
  Table,
  Button,
  Form,
  Input,
  Space,
  Modal,
  message,
  Spin,
} from "antd";

const { Search } = Input;

function App() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [form] = Form.useForm();
  const [isModalVisible, setIsModalVisible] = useState(false);

  const API = "http://localhost:8080";

  // Fetch all tasks
  const fetchTasks = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/tasks`);
      const data = await res.json();
      setTasks(data);
    } catch (err) {
      message.error("Failed to fetch tasks");
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  // Create task
  const onCreateTask = async (values) => {
    try {
      await fetch(`${API}/tasks`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      message.success("Task saved");
      fetchTasks();
      setIsModalVisible(false);
      form.resetFields();
    } catch (err) {
      message.error("Failed to save task");
    }
  };

  // Delete task
  const onDeleteTask = async (id) => {
    try {
      await fetch(`${API}/task/${id}`, { method: "DELETE" });
      message.success("Task deleted");
      fetchTasks();
    } catch (err) {
      message.error("Failed to delete task");
    }
  };

  // Execute task
  const onExecuteTask = async (id) => {
    try {
      const res = await fetch(`${API}/execute/${id}`, { method: "PUT" });
      const execResult = await res.json();
      Modal.info({
        title: "Execution Result",
        content: (
          <pre style={{ whiteSpace: "pre-wrap" }}>{execResult.output}</pre>
        ),
      });
      fetchTasks();
    } catch (err) {
      message.error("Failed to execute task");
    }
  };

  // Search
  const onSearch = async (value) => {
    if (!value) {
      fetchTasks();
      return;
    }
    try {
      const res = await fetch(`${API}/search?name=${value}`);
      if (res.status === 404) {
        message.info("No tasks found");
        setTasks([]);
        return;
      }
      const data = await res.json();
      setTasks(data);
    } catch (err) {
      message.error("Search failed");
    }
  };

  const columns = [
    { title: "ID", dataIndex: "id" },
    { title: "Name", dataIndex: "name" },
    { title: "Owner", dataIndex: "owner" },
    { title: "Command", dataIndex: "command" },
    {
      title: "Executions",
      render: (_, record) => record.taskExecutions?.length || 0,
    },
    {
      title: "Actions",
      render: (_, record) => (
        <Space>
          <Button onClick={() => onExecuteTask(record.id)} type="primary">
            Run
          </Button>
          <Button onClick={() => onDeleteTask(record.id)} danger>
            Delete
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: 20 }}>
      <h1>Task Runner UI</h1>
      <Space style={{ marginBottom: 16 }}>
        <Search
          placeholder="Search by name"
          onSearch={onSearch}
          allowClear
          enterButton
        />
        <Button type="primary" onClick={() => setIsModalVisible(true)}>
          New Task
        </Button>
      </Space>

      <Spin spinning={loading}>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={tasks}
          pagination={false}
        />
      </Spin>

      <Modal
        title="Create Task"
        open={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        onOk={() => form.submit()}
      >
        <Form form={form} layout="vertical" onFinish={onCreateTask}>
          <Form.Item name="id" label="Task ID" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="name" label="Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="owner" label="Owner" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item
            name="command"
            label="Command"
            rules={[{ required: true }]}
          >
            <Input />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default App;
