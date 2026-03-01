import React, { useState, useEffect } from 'react';
import { Tree, Button, Input, Space, message, Typography, Tag } from 'antd';
import { PlusOutlined, FolderOutlined, FolderOpenOutlined, FolderAddOutlined } from '@ant-design/icons';
import type { TreeProps } from 'antd';
import './CategoryTree.css';

const { Text } = Typography;

interface CategoryNode {
  id: string;
  title: string;
  level: 1 | 2 | 3;
  parentId?: string;
  children?: CategoryNode[];
  key: string;
}

const initialCategories: CategoryNode[] = [
  {
    id: '1',
    title: '電子產品',
    level: 1,
    key: '1',
    children: [
      {
        id: '1-1',
        title: '手機',
        level: 2,
        parentId: '1',
        key: '1-1',
        children: [
          { id: '1-1-1', title: '智能手機', level: 3, parentId: '1-1', key: '1-1-1' },
          { id: '1-1-2', title: '功能手機', level: 3, parentId: '1-1', key: '1-1-2' },
        ],
      },
      {
        id: '1-2',
        title: '電腦',
        level: 2,
        parentId: '1',
        key: '1-2',
        children: [
          { id: '1-2-1', title: '筆記本電腦', level: 3, parentId: '1-2', key: '1-2-1' },
          { id: '1-2-2', title: '台式電腦', level: 3, parentId: '1-2', key: '1-2-2' },
        ],
      },
    ],
  },
  {
    id: '2',
    title: '服裝',
    level: 1,
    key: '2',
    children: [
      {
        id: '2-1',
        title: '男裝',
        level: 2,
        parentId: '2',
        key: '2-1',
        children: [
          { id: '2-1-1', title: '上衣', level: 3, parentId: '2-1', key: '2-1-1' },
          { id: '2-1-2', title: '褲子', level: 3, parentId: '2-1', key: '2-1-2' },
        ],
      },
      {
        id: '2-2',
        title: '女裝',
        level: 2,
        parentId: '2',
        key: '2-2',
        children: [
          { id: '2-2-1', title: '連衣裙', level: 3, parentId: '2-2', key: '2-2-1' },
          { id: '2-2-2', title: '外套', level: 3, parentId: '2-2', key: '2-2-2' },
        ],
      },
    ],
  },
  {
    id: '3',
    title: '食品',
    level: 1,
    key: '3',
    children: [
      {
        id: '3-1',
        title: '生鮮食品',
        level: 2,
        parentId: '3',
        key: '3-1',
        children: [
          { id: '3-1-1', title: '蔬菜', level: 3, parentId: '3-1', key: '3-1-1' },
          { id: '3-1-2', title: '水果', level: 3, parentId: '3-1', key: '3-1-2' },
        ],
      },
      {
        id: '3-2',
        title: '包裝食品',
        level: 2,
        parentId: '3',
        key: '3-2',
        children: [
          { id: '3-2-1', title: '零食', level: 3, parentId: '3-2', key: '3-2-1' },
          { id: '3-2-2', title: '飲料', level: 3, parentId: '3-2', key: '3-2-2' },
        ],
      },
    ],
  },
];

interface CategoryTreeProps {
  onSelectCategory?: (categoryId: string) => void;
  selectedCategoryId?: string;
}

const CategoryTree: React.FC<CategoryTreeProps> = ({ onSelectCategory, selectedCategoryId }) => {
  const [treeData, setTreeData] = useState<CategoryNode[]>(initialCategories);
  const [selectedKeys, setSelectedKeys] = useState<string[]>(selectedCategoryId ? [selectedCategoryId] : []);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [expandedKeys, setExpandedKeys] = useState<string[]>(['1', '2', '3']);

  useEffect(() => {
    if (selectedCategoryId) {
      setSelectedKeys([selectedCategoryId]);
    }
  }, [selectedCategoryId]);

  const findNode = (nodes: CategoryNode[], key: string): CategoryNode | null => {
    for (const node of nodes) {
      if (node.key === key) return node;
      if (node.children) {
        const found = findNode(node.children, key);
        if (found) return found;
      }
    }
    return null;
  };

  const addCategory = () => {
    if (!newCategoryName.trim()) {
      message.warning('請輸入分類名稱');
      return;
    }

    const selectedKey = selectedKeys[0];
    let newCategory: CategoryNode;

    if (!selectedKey) {
      const newId = `${treeData.length + 1}`;
      newCategory = {
        id: newId,
        title: newCategoryName,
        level: 1,
        key: newId,
      };
      setTreeData([...treeData, newCategory]);
      message.success(`已添加一級分類：${newCategoryName}`);
    } else {
      const selectedNode = findNode(treeData, selectedKey);
      if (!selectedNode) return;

      if (selectedNode.level === 3) {
        message.warning('無法在三級分類下添加子分類');
        return;
      }

      const newLevel = (selectedNode.level + 1) as 2 | 3;
      const newId = `${selectedNode.id}-${(selectedNode.children?.length || 0) + 1}`;
      newCategory = {
        id: newId,
        title: newCategoryName,
        level: newLevel,
        parentId: selectedNode.id,
        key: newId,
      };

      const updateTree = (nodes: CategoryNode[]): CategoryNode[] => {
        return nodes.map(node => {
          if (node.key === selectedKey) {
            return {
              ...node,
              children: [...(node.children || []), newCategory],
            };
          }
          if (node.children) {
            return {
              ...node,
              children: updateTree(node.children),
            };
          }
          return node;
        });
      };

      setTreeData(updateTree(treeData));
      setExpandedKeys([...expandedKeys, selectedKey]);
      message.success(`已添加${newLevel === 2 ? '二' : '三'}級分類：${newCategoryName}`);
    }

    setNewCategoryName('');
    setSelectedKeys([newCategory.key]);
    if (onSelectCategory) {
      onSelectCategory(newCategory.id);
    }
  };

  const handleSelect: TreeProps['onSelect'] = (keys) => {
    setSelectedKeys(keys as string[]);
    if (keys.length > 0 && onSelectCategory) {
      const selectedKey = keys[0] as string;
      const selectedNode = findNode(treeData, selectedKey);
      if (selectedNode) {
        onSelectCategory(selectedNode.id);
      }
    }
  };

  const handleExpand: TreeProps['onExpand'] = (keys) => {
    setExpandedKeys(keys as string[]);
  };

  const getSelectedNodeInfo = () => {
    if (selectedKeys.length === 0) {
      return { level: 0, title: '無', canAdd: true };
    }
    const selectedNode = findNode(treeData, selectedKeys[0]);
    if (!selectedNode) return { level: 0, title: '無', canAdd: true };
    
    return {
      level: selectedNode.level,
      title: selectedNode.title,
      canAdd: selectedNode.level < 3,
    };
  };

  const selectedInfo = getSelectedNodeInfo();

  const titleRender = (nodeData: CategoryNode) => {
    const getIcon = () => {
      if (nodeData.level === 1) return <FolderOpenOutlined style={{ color: '#8b5cf6' }} />;
      if (nodeData.level === 2) return <FolderOutlined style={{ color: '#10b981' }} />;
      return <FolderOutlined style={{ color: '#f59e0b' }} />;
    };

    const getLevelTag = () => {
      const colors = {
        1: { bg: 'rgba(139, 92, 246, 0.15)', color: '#8b5cf6' },
        2: { bg: 'rgba(16, 185, 129, 0.15)', color: '#10b981' },
        3: { bg: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b' },
      };
      const levelText = ['一級', '二級', '三級'][nodeData.level - 1];
      return (
        <Tag
          style={{
            background: colors[nodeData.level].bg,
            color: colors[nodeData.level].color,
            border: `1px solid ${colors[nodeData.level].color}30`,
            borderRadius: 6,
            padding: '2px 8px',
            fontSize: 11,
            marginLeft: 8,
          }}
        >
          {levelText}
        </Tag>
      );
    };

    return (
      <div className="tree-node-title">
        {getIcon()}
        <span style={{ marginLeft: 8 }}>{nodeData.title}</span>
        {getLevelTag()}
      </div>
    );
  };

  return (
    <div className="category-tree-container">
      <div className="category-tree-header">
        <h3>
          <FolderAddOutlined style={{ marginRight: 8, color: '#8b5cf6' }} />
          商品分類管理
        </h3>
        <Text type="secondary">最多支持 3 級分類結構</Text>
      </div>

      <div className="category-tree-info">
        <div className="info-item">
          <span className="info-label">當前選擇：</span>
          <span className="info-value">{selectedInfo.title}</span>
        </div>
        <div className="info-item">
          <span className="info-label">分類級別：</span>
          <span className="info-value">
            {selectedInfo.level === 0 ? '無' : `${selectedInfo.level} 級`}
          </span>
        </div>
        <div className="info-item">
          <span className="info-label">可添加：</span>
          <span className="info-value">
            {selectedInfo.canAdd ? '是' : '否'}
          </span>
        </div>
      </div>

      <div className="category-tree-content">
        <Tree
          className="category-tree"
          treeData={treeData}
          selectedKeys={selectedKeys}
          expandedKeys={expandedKeys}
          onSelect={handleSelect}
          onExpand={handleExpand}
          titleRender={titleRender}
          showLine
          defaultExpandAll={false}
          blockNode
        />
      </div>

      <div className="category-tree-actions">
        <Space direction="vertical" style={{ width: '100%' }}>
          <Input
            placeholder="輸入新分類名稱"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            onPressEnter={addCategory}
            size="large"
            className="category-input"
          />
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={addCategory}
            disabled={!newCategoryName.trim() || (selectedInfo.level === 3 && selectedKeys.length > 0)}
            size="large"
            className="add-category-btn"
          >
            {selectedKeys.length === 0 ? '添加一級分類' : 
             selectedInfo.level === 1 ? '添加二級分類' :
             selectedInfo.level === 2 ? '添加三級分類' : '添加分類'}
          </Button>
          <Text type="secondary" className="action-hint">
            {selectedKeys.length === 0 
              ? '未選擇任何分類，將添加為一級分類'
              : selectedInfo.level === 3
                ? '已選擇三級分類，無法添加子分類'
                : `將在「${selectedInfo.title}」下添加${selectedInfo.level === 1 ? '二' : '三'}級分類`}
          </Text>
        </Space>
      </div>
    </div>
  );
};

export default CategoryTree;